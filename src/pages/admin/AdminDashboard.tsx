import { useState } from "react";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Users,
  Wrench,
  CheckCircle,
  Clock,
  AlertTriangle,
  MapPin,
  Phone,
  User,
  ChevronDown,
  BadgeCheck,
  Navigation,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAllRequests, useUpdateRequest } from "@/hooks/useServiceRequests";
import { useMechanics } from "@/hooks/useMechanics";
import { LeafletMap } from "@/components/map/LeafletMap";
import { AdminLayout } from "@/components/layout/AdminLayout";

const statusConfig: Record<string, { variant: "pending" | "warning" | "inProgress" | "completed" | "destructive"; label: string }> = {
  pending: { variant: "pending", label: "Pending" },
  approved: { variant: "warning", label: "Approved" },
  assigned: { variant: "inProgress", label: "Assigned" },
  in_progress: { variant: "inProgress", label: "In Progress" },
  completed: { variant: "completed", label: "Completed" },
  cancelled: { variant: "destructive", label: "Cancelled" },
};

const serviceTypeLabels: Record<string, string> = {
  emergency_rescue: "Emergency Rescue",
  repair_at_home: "Repair at Home",
  normal_service: "Normal Service",
};

export default function AdminDashboard() {
  const { requests, isLoading: requestsLoading } = useAllRequests();
  const updateRequest = useUpdateRequest();
  const { mechanics, availableMechanics, assignMechanic } = useMechanics();
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);
  const [assignSelections, setAssignSelections] = useState<Record<string, string>>({});

  const stats = {
    total: requests?.length || 0,
    pending: requests?.filter((r) => r.status === "pending").length || 0,
    inProgress: requests?.filter((r) => r.status === "in_progress").length || 0,
    completed: requests?.filter((r) => r.status === "completed").length || 0,
  };

  const handleApproveRequest = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "approved" },
    });
  };

  const handleAssignMechanic = async (requestId: string, mechanicId: string) => {
    if (!mechanicId) return;
    await assignMechanic.mutateAsync({
      requestId,
      mechanicId,
    });
    setAssignSelections((prev) => ({ ...prev, [requestId]: "" }));
  };

  const handleCancelRequest = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "cancelled" },
    });
  };

  const handleCompleteRequest = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: {
        status: "completed",
        completed_at: new Date().toISOString(),
      },
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage service requests and mechanics</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total Requests</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Wrench className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.inProgress}</p>
                  <p className="text-xs text-muted-foreground">In Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completed}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="requests" className="space-y-4">
          <TabsList>
            <TabsTrigger value="requests">Service Requests</TabsTrigger>
            <TabsTrigger value="mechanics">Mechanics</TabsTrigger>
            <TabsTrigger value="map">Live Map</TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="space-y-4">
            <div className="space-y-4">
              <h2 className="font-semibold">All Requests</h2>
              {requestsLoading ? (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">Loading...</CardContent>
                </Card>
              ) : requests?.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">No requests yet</CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {requests?.map((request) => {
                    const isExpanded = expandedRequestId === request.id;
                    const mechanicSelection = assignSelections[request.id] ?? "";
                    return (
                      <Card
                        key={request.id}
                        variant={isExpanded ? "elevated" : "default"}
                        className={`transition-all ${isExpanded ? "border-primary/50" : ""}`}
                      >
                        <button
                          type="button"
                          className="w-full"
                          onClick={() =>
                            setExpandedRequestId((prev) => (prev === request.id ? null : request.id))
                          }
                        >
                          <CardContent className="p-4 text-left">
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {request.id.slice(0, 8)}
                                  </span>
                                  <Badge variant={statusConfig[request.status]?.variant || "pending"}>
                                    {statusConfig[request.status]?.label || request.status}
                                  </Badge>
                                  {request.service_type === "emergency_rescue" && (
                                    <Badge variant="destructive">
                                      <AlertTriangle className="w-3 h-3 mr-1" />
                                      Emergency
                                    </Badge>
                                  )}
                                </div>
                                <h3 className="font-medium">{request.client_name}</h3>
                                <p className="text-sm text-muted-foreground">
                                  {request.car_year} {request.car_make} {request.car_model}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {serviceTypeLabels[request.service_type]}
                                </p>
                              </div>
                              <ChevronDown
                                className={`w-5 h-5 text-muted-foreground transition-transform ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                              />
                            </div>
                          </CardContent>
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4">
                            <div className="border-t border-border pt-4 space-y-4">
                              <div className="space-y-2">
                                <h4 className="font-medium flex items-center gap-2">
                                  <User className="w-4 h-4 text-primary" />
                                  Client
                                </h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <span className="text-muted-foreground">Name</span>
                                  <span>{request.client_name}</span>
                                  <span className="text-muted-foreground">Phone</span>
                                  <span>{request.client_phone}</span>
                                  <span className="text-muted-foreground">Email</span>
                                  <span>{request.client_email}</span>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <h4 className="font-medium flex items-center gap-2">
                                  <Wrench className="w-4 h-4 text-primary" />
                                  Vehicle
                                </h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <span className="text-muted-foreground">Make</span>
                                  <span>{request.car_make}</span>
                                  <span className="text-muted-foreground">Model</span>
                                  <span>{request.car_model}</span>
                                  <span className="text-muted-foreground">Year</span>
                                  <span>{request.car_year}</span>
                                  <span className="text-muted-foreground">Plate</span>
                                  <span className="font-mono">{request.license_plate}</span>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <h4 className="font-medium flex items-center gap-2">
                                  <MapPin className="w-4 h-4 text-primary" />
                                  Location
                                </h4>
                                <p className="text-sm">{request.location_address}</p>
                                {request.location_lat && request.location_lng && (
                                  <div className="mt-3 space-y-2">
                                    <div className="h-48 rounded-lg overflow-hidden border border-border">
                                      <LeafletMap
                                        center={[request.location_lat, request.location_lng]}
                                        zoom={15}
                                        markers={[
                                          {
                                            position: [request.location_lat, request.location_lng],
                                            popup: `${request.client_name} - ${request.location_address}`,
                                            icon: "client",
                                          },
                                        ]}
                                      />
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="w-full"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        window.open(
                                          `https://www.google.com/maps/dir/?api=1&destination=${request.location_lat},${request.location_lng}`,
                                          "_blank"
                                        );
                                      }}
                                    >
                                      <Navigation className="w-4 h-4 mr-2" />
                                      Get Directions
                                    </Button>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-2">
                                <h4 className="font-medium">Problem Description</h4>
                                <p className="text-sm text-muted-foreground">
                                  {request.problem_description}
                                </p>
                              </div>

                              <div className="flex flex-col gap-3 pt-2">
                                {request.status === "pending" && (
                                  <Button
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleApproveRequest(request.id);
                                    }}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Approve Request
                                  </Button>
                                )}

                                {request.status === "approved" && (
                                  <div className="space-y-2">
                                    <Select
                                      value={mechanicSelection}
                                      onValueChange={(value) =>
                                        setAssignSelections((prev) => ({
                                          ...prev,
                                          [request.id]: value,
                                        }))
                                      }
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select a mechanic" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {availableMechanics.map((mechanic) => (
                                          <SelectItem key={mechanic.id} value={mechanic.id}>
                                            {mechanic.profile?.full_name || "Unknown"} - ★ {" "}
                                            {mechanic.rating?.toFixed(1) || "N/A"}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <Button
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleAssignMechanic(request.id, mechanicSelection);
                                      }}
                                      disabled={!mechanicSelection}
                                      className="w-full"
                                    >
                                      <Users className="w-4 h-4 mr-2" />
                                      Assign Mechanic
                                    </Button>
                                  </div>
                                )}

                                {["assigned", "in_progress"].includes(request.status) && (
                                  <Button
                                    variant="secondary"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleCompleteRequest(request.id);
                                    }}
                                  >
                                    <BadgeCheck className="w-4 h-4 mr-2" />
                                    Mark as Completed
                                  </Button>
                                )}

                                {["pending", "approved", "assigned"].includes(request.status) && (
                                  <Button
                                    variant="destructive"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleCancelRequest(request.id);
                                    }}
                                  >
                                    Cancel Request
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="mechanics" className="space-y-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mechanics?.map((mechanic) => (
                <Card key={mechanic.id} variant="elevated">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">{mechanic.profile?.full_name || "Unknown"}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>★ {mechanic.rating?.toFixed(1) || "N/A"}</span>
                          <span>•</span>
                          <span>{mechanic.total_jobs || 0} jobs</span>
                        </div>
                      </div>
                      <Badge variant={mechanic.is_available ? "completed" : "pending"}>
                        {mechanic.is_available ? "Available" : "Busy"}
                      </Badge>
                    </div>
                    {mechanic.specializations && mechanic.specializations.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {mechanic.specializations.map((spec) => (
                          <Badge key={spec} variant="secondary" className="text-xs">
                            {spec}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {mechanic.profile?.phone && (
                      <Button variant="outline" size="sm" className="w-full mt-3" asChild>
                        <a href={`tel:${mechanic.profile.phone}`}>
                          <Phone className="w-4 h-4 mr-2" />
                          Call
                        </a>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="map">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Live Mechanic Locations</CardTitle>
                <CardDescription>Track all active mechanics in real-time</CardDescription>
              </CardHeader>
              <CardContent>
                <LeafletMap
                  center={[40.7128, -74.006]}
                  zoom={12}
                  className="h-[500px]"
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
