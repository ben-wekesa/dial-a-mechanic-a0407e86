import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Clock,
  CheckCircle,
  User,
  MapPin,
  Car,
  Phone,
  Wrench,
  Navigation,
  Loader2,
  AlertCircle,
  XCircle,
  CreditCard,
  DollarSign,
  Copy,
  Check,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LeafletMap } from "@/components/map/LeafletMap";
import { useAuth } from "@/hooks/useAuth";
import { useServiceRequests } from "@/hooks/useServiceRequests";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";

type RequestStatus = Database["public"]["Enums"]["request_status"];
type ServiceRequest = Database["public"]["Tables"]["service_requests"]["Row"];

const statusConfig: Record<RequestStatus, { variant: "pending" | "warning" | "inProgress" | "completed" | "destructive"; icon: React.ElementType }> = {
  pending: { variant: "pending", icon: Clock },
  approved: { variant: "warning", icon: CheckCircle },
  assigned: { variant: "inProgress", icon: User },
  in_progress: { variant: "inProgress", icon: Wrench },
  completed: { variant: "completed", icon: CheckCircle },
  cancelled: { variant: "destructive", icon: XCircle },
};

const statusSteps = ["Pending", "Approved", "Assigned", "In Progress", "Completed"];

function getStepIndex(status: RequestStatus): number {
  const mapping: Record<RequestStatus, number> = {
    pending: 0,
    approved: 1,
    assigned: 2,
    in_progress: 3,
    completed: 4,
    cancelled: -1,
  };
  return mapping[status] ?? 0;
}

function getStatusLabel(status: RequestStatus): string {
  const labels: Record<RequestStatus, string> = {
    pending: "Pending Approval",
    approved: "Approved",
    assigned: "Mechanic Assigned",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };
  return labels[status];
}

function getServiceTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    emergency_rescue: "Emergency Rescue",
    repair_at_home: "Repair at Home",
    normal_service: "Normal Service",
  };
  return labels[type] || type;
}

export default function OrderStatus() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { requests, isLoading } = useServiceRequests();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<ServiceRequest | null>(null);
  const [mechanicProfile, setMechanicProfile] = useState<{ full_name: string; phone: string } | null>(null);
  const [mechanicRating, setMechanicRating] = useState<number | null>(null);
  const [paymentRef, setPaymentRef] = useState("");
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [copiedPaybill, setCopiedPaybill] = useState(false);
  
  const { mechanicLocation, subscribeToLocation } = useMechanicLocation();

  // Set first order as selected when loaded
  useEffect(() => {
    if (requests.length > 0 && !selectedOrder) {
      setSelectedOrder(requests[0]);
    }
  }, [requests, selectedOrder]);

  // Subscribe to real-time updates for orders
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('order-status-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'service_requests',
          filter: `client_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new && selectedOrder?.id === (payload.new as ServiceRequest).id) {
            setSelectedOrder(payload.new as ServiceRequest);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, selectedOrder?.id]);

  // Fetch mechanic profile when order has mechanic assigned
  useEffect(() => {
    const fetchMechanicInfo = async () => {
      if (!selectedOrder?.mechanic_id) {
        setMechanicProfile(null);
        setMechanicRating(null);
        return;
      }

      // Get mechanic info
      const { data: mechanic } = await supabase
        .from('mechanics')
        .select('user_id, rating')
        .eq('id', selectedOrder.mechanic_id)
        .maybeSingle();

      if (mechanic) {
        setMechanicRating(mechanic.rating);
        
        // Get profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, phone')
          .eq('id', mechanic.user_id)
          .maybeSingle();

        if (profile) {
          setMechanicProfile(profile);
        }
      }
    };

    fetchMechanicInfo();
  }, [selectedOrder?.mechanic_id]);

  // Subscribe to mechanic location updates
  useEffect(() => {
    if ((selectedOrder?.status === 'assigned' || selectedOrder?.status === 'in_progress') && selectedOrder?.id) {
      const unsubscribe = subscribeToLocation(selectedOrder.id);
      return unsubscribe;
    }
  }, [selectedOrder?.status, selectedOrder?.id, subscribeToLocation]);

  const handleSubmitPayment = async (orderId: string) => {
    if (!paymentRef.trim()) {
      toast({ title: "Reference Required", description: "Enter your M-Pesa transaction code.", variant: "destructive" });
      return;
    }
    setIsSubmittingPayment(true);
    const { error } = await supabase
      .from("service_requests")
      .update({ payment_status: "pending", payment_reference: paymentRef.trim() })
      .eq("id", orderId);
    setIsSubmittingPayment(false);
    if (error) {
      toast({ title: "Error", description: "Could not submit payment. Try again.", variant: "destructive" });
    } else {
      toast({ title: "Payment Submitted", description: "Your payment reference has been sent to admin for confirmation." });
      setPaymentRef("");
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => prev ? { ...prev, payment_status: "pending", payment_reference: paymentRef.trim() } as ServiceRequest : prev);
      }
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedPaybill(true);
      setTimeout(() => setCopiedPaybill(false), 2000);
    });
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-md mx-auto text-center">
              <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">Login Required</h1>
              <p className="text-muted-foreground mb-6">
                Please login to view your service orders.
              </p>
              <Button onClick={() => navigate("/login")}>
                Login
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-md mx-auto text-center">
              <Wrench className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">No Orders Yet</h1>
              <p className="text-muted-foreground mb-6">
                You haven't made any service requests yet.
              </p>
              <Button onClick={() => navigate("/request")}>
                Request a Mechanic
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              Track Your <span className="text-gradient">Orders</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Monitor the status of your service requests and track your assigned mechanic in real-time.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4 max-w-5xl mx-auto"
          >
            <h2 className="font-semibold text-lg">Your Orders</h2>
            {requests.map((order) => {
              const StatusIcon = statusConfig[order.status]?.icon || Clock;
              const isOpen = selectedOrder?.id === order.id;
              return (
                <Card
                  key={order.id}
                  variant={isOpen ? "elevated" : "default"}
                  className={cn(
                    "transition-all", 
                    isOpen ? "border-primary/50 shadow-lg" : "hover:border-border"
                  )}
                >
                  <button
                    className="w-full text-left"
                    onClick={() => setSelectedOrder(isOpen ? null : order)}
                  >
                    <CardContent className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm text-muted-foreground">
                            {order.id.slice(0, 8)}
                          </span>
                          <Badge variant={statusConfig[order.status]?.variant}>
                            {getStatusLabel(order.status)}
                          </Badge>
                        </div>
                        <h3 className="font-medium flex items-center gap-2">
                          {getServiceTypeLabel(order.service_type)}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {[order.car_make, order.car_model].filter(Boolean).join(" ") || "Vehicle details pending"}
                        </p>
                      </div>
                      <StatusIcon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    </CardContent>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 space-y-4">
                      {order.status !== 'cancelled' && (
                        <Card variant="glass">
                          <CardHeader>
                            <CardTitle>Order Progress</CardTitle>
                            <CardDescription>
                              Order {order.id.slice(0, 8)} • Created {new Date(order.created_at).toLocaleString()}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center justify-between relative">
                              <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
                              <div
                                className="absolute top-4 left-0 h-0.5 bg-primary transition-all duration-500"
                                style={{
                                  width: `${(getStepIndex(order.status) / (statusSteps.length - 1)) * 100}%`,
                                }}
                              />
                              {statusSteps.map((step, idx) => {
                                const isActive = idx <= getStepIndex(order.status);
                                const isCurrent = idx === getStepIndex(order.status);
                                return (
                                  <div key={step} className="relative flex flex-col items-center z-10">
                                    <div
                                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                                        isActive
                                          ? "bg-primary text-primary-foreground"
                                          : "bg-muted text-muted-foreground"
                                      } ${isCurrent ? "ring-4 ring-primary/20" : ""}`}
                                    >
                                      {isActive ? (
                                        <CheckCircle className="w-4 h-4" />
                                      ) : (
                                        <span className="text-xs font-medium">{idx + 1}</span>
                                      )}
                                    </div>
                                    <span
                                      className={`mt-2 text-xs font-medium text-center max-w-[80px] ${
                                        isActive ? "text-foreground" : "text-muted-foreground"
                                      }`}
                                    >
                                      {step}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {order.status === 'cancelled' && (
                        <Card variant="elevated" className="border-destructive/50">
                          <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                              <XCircle className="w-12 h-12 text-destructive" />
                              <div>
                                <h3 className="font-semibold text-lg">Order Cancelled</h3>
                                <p className="text-muted-foreground">
                                  This order has been cancelled.
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      <div className="grid sm:grid-cols-2 gap-4">
                        <Card variant="glass">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <Car className="w-4 h-4 text-primary" />
                              Vehicle
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Make</span>
                              <span>{order.car_make || "—"}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Model</span>
                              <span>{order.car_model || "—"}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Year</span>
                              <span>{order.car_year || "—"}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Plate</span>
                              <span className="font-mono">{order.license_plate || "—"}</span>
                            </div>
                          </CardContent>
                        </Card>

                        <Card variant="glass">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-primary" />
                              Location
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground mb-3">
                              {order.location_address}
                            </p>
                            {order.location_lat && order.location_lng && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full"
                                onClick={() => window.open(`https://www.google.com/maps?q=${order.location_lat},${order.location_lng}`, '_blank')}
                              >
                                <Navigation className="w-4 h-4 mr-2" />
                                Open in Maps
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      </div>

                      {mechanicProfile && (
                        <Card variant="elevated">
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <User className="w-5 h-5 text-primary" />
                              Assigned Mechanic
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center gap-4">
                              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="w-8 h-8 text-primary" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">{mechanicProfile.full_name}</h3>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  {mechanicRating && <span>★ {mechanicRating.toFixed(1)} Rating</span>}
                                </div>
                              </div>
                              {mechanicProfile.phone && (
                                <Button variant="outline" asChild>
                                  <a href={`tel:${mechanicProfile.phone}`}>
                                    <Phone className="w-4 h-4 mr-2" />
                                    Call
                                  </a>
                                </Button>
                              )}
                            </div>

                            {(order.status === 'assigned' || order.status === 'in_progress') && order.location_lat && order.location_lng && (
                              <div className="mt-4 rounded-xl overflow-hidden border border-border">
                                <LeafletMap
                                  className="h-[250px]"
                                  center={[order.location_lat, order.location_lng]}
                                  clientPosition={[order.location_lat, order.location_lng]}
                                  mechanicPosition={mechanicLocation ? [mechanicLocation.latitude, mechanicLocation.longitude] : undefined}
                                  showRoute={!!mechanicLocation}
                                />
                                {!mechanicLocation && (
                                  <div className="bg-muted text-muted-foreground text-sm px-4 py-2 border-t border-border">
                                    Waiting for your mechanic to share their live location...
                                  </div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}

                      <Card variant="glass">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Wrench className="w-4 h-4 text-primary" />
                            Problem Description
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            {order.problem_description}
                          </p>
                        </CardContent>
                      </Card>

                      {/* Payment Section — shown once job is completed */}
                      {order.status === "completed" && (
                        <Card variant="elevated" className="border-primary/30">
                          <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2">
                              <CreditCard className="w-5 h-5 text-primary" />
                              Payment
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Amount Due */}
                            <div className="flex items-center justify-between bg-primary/10 p-4 rounded-xl">
                              <div className="flex items-center gap-2">
                                <DollarSign className="w-5 h-5 text-primary" />
                                <span className="font-semibold">Amount Due</span>
                              </div>
                              <span className="text-2xl font-bold text-primary">
                                KES {(order.final_cost || order.estimated_cost || 0).toLocaleString()}
                              </span>
                            </div>

                            {(order as any).payment_status === "paid" ? (
                              <div className="flex items-center gap-3 p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                                <CheckCircle className="w-6 h-6 text-green-500" />
                                <div>
                                  <p className="font-semibold text-green-600">Payment Confirmed</p>
                                  {(order as any).payment_reference && (
                                    <p className="text-xs text-muted-foreground">Ref: {(order as any).payment_reference}</p>
                                  )}
                                </div>
                              </div>
                            ) : (order as any).payment_status === "pending" ? (
                              <div className="flex items-center gap-3 p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/20">
                                <Clock className="w-6 h-6 text-yellow-500" />
                                <div>
                                  <p className="font-semibold text-yellow-600">Payment Under Review</p>
                                  <p className="text-sm text-muted-foreground">Your reference has been received. Admin will confirm shortly.</p>
                                  {(order as any).payment_reference && (
                                    <p className="text-xs text-muted-foreground mt-1">Ref: {(order as any).payment_reference}</p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {/* M-Pesa Payment Steps */}
                                <div className="space-y-2">
                                  <p className="text-sm font-medium">Pay via M-Pesa — follow these steps:</p>
                                  <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside bg-secondary/50 p-4 rounded-xl">
                                    <li>Open <strong>M-Pesa</strong> on your phone</li>
                                    <li>Select <strong>Lipa na M-Pesa</strong> → <strong>Pay Bill</strong></li>
                                    <li>
                                      Enter Business No:{" "}
                                      <span className="font-mono font-bold text-foreground">400200</span>
                                      <button
                                        onClick={() => copyToClipboard("400200")}
                                        className="ml-2 inline-flex items-center gap-1 text-primary hover:underline text-xs"
                                      >
                                        {copiedPaybill ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                        {copiedPaybill ? "Copied" : "Copy"}
                                      </button>
                                    </li>
                                    <li>Enter Account No: <span className="font-mono font-bold text-foreground">{order.id.slice(0, 8).toUpperCase()}</span></li>
                                    <li>Enter Amount: <strong>KES {(order.final_cost || order.estimated_cost || 0).toLocaleString()}</strong></li>
                                    <li>Enter your M-Pesa PIN and confirm</li>
                                  </ol>
                                </div>
                                {/* Reference Input */}
                                <div className="space-y-2">
                                  <Label htmlFor={`payref-${order.id}`} className="font-medium">M-Pesa Transaction Code</Label>
                                  <p className="text-xs text-muted-foreground">Enter the confirmation code from your M-Pesa message (e.g. QGH3X7Y2KL)</p>
                                  <div className="flex gap-2">
                                    <Input
                                      id={`payref-${order.id}`}
                                      placeholder="e.g. QGH3X7Y2KL"
                                      value={paymentRef}
                                      onChange={(e) => setPaymentRef(e.target.value.toUpperCase())}
                                      className="font-mono"
                                    />
                                    <Button
                                      onClick={() => handleSubmitPayment(order.id)}
                                      disabled={isSubmittingPayment || !paymentRef.trim()}
                                    >
                                      {isSubmittingPayment ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit"}
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
}