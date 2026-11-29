import { useState } from "react";
import {
  ClipboardList,
  CheckCircle,
  AlertTriangle,
  MapPin,
  User,
  Wrench,
  Phone,
  Mail,
  Calendar,
  Filter,
  Search,
  CreditCard,
  DollarSign,
} from "lucide-react";
import { RequestLocationMap } from "@/components/admin/RequestLocationMap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAllRequests, useUpdateRequest } from "@/hooks/useServiceRequests";
import { useMechanics } from "@/hooks/useMechanics";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { format } from "date-fns";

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

export default function AdminRequests() {
  const { requests, isLoading } = useAllRequests();
  const updateRequest = useUpdateRequest();
  const { availableMechanics, assignMechanic } = useMechanics();
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [assigningMechanic, setAssigningMechanic] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  const filteredRequests = requests?.filter((request) => {
    const matchesSearch =
      request.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.car_make.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.car_model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.license_plate.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || request.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleApproveRequest = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "approved" },
    });
  };

  const handleAssignMechanic = async (requestId: string) => {
    if (!assigningMechanic) return;
    await assignMechanic.mutateAsync({
      requestId,
      mechanicId: assigningMechanic,
    });
    setAssigningMechanic("");
  };

  const handleCancelRequest = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "cancelled" },
    });
  };

  const handleConfirmPayment = async (requestId: string) => {
    setConfirmingPayment(true);
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { payment_status: "paid" } as any,
    });
    setConfirmingPayment(false);
  };

  const selectedRequestData = requests?.find((r) => r.id === selectedRequest);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Service Requests</h1>
          <p className="text-muted-foreground">Manage and track all service requests</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by client, vehicle, or plate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Requests List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">All Requests ({filteredRequests?.length || 0})</h2>
            </div>
            {isLoading ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">Loading...</CardContent></Card>
            ) : filteredRequests?.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No requests found</CardContent></Card>
            ) : (
              <div className="space-y-3 max-h-[700px] overflow-y-auto pr-2">
                {filteredRequests?.map((request) => (
                  <Card
                    key={request.id}
                    variant={selectedRequest === request.id ? "elevated" : "default"}
                    className={`cursor-pointer transition-all ${
                      selectedRequest === request.id ? "border-primary/50 ring-1 ring-primary/20" : ""
                    }`}
                    onClick={() => setSelectedRequest(request.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs text-muted-foreground">
                              #{request.id.slice(0, 8)}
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
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>{serviceTypeLabels[request.service_type]}</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(request.created_at), "MMM d, HH:mm")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Request Details */}
          <div className="lg:sticky lg:top-4">
            {selectedRequestData ? (
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Request Details</span>
                    <Badge variant={statusConfig[selectedRequestData.status]?.variant || "pending"}>
                      {statusConfig[selectedRequestData.status]?.label}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    ID: {selectedRequestData.id}
                    <br />
                    Created: {format(new Date(selectedRequestData.created_at), "PPpp")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Client Info */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <User className="w-4 h-4 text-primary" />
                      Client Information
                    </h4>
                    <div className="grid gap-2 text-sm bg-secondary/50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span>{selectedRequestData.client_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <a href={`tel:${selectedRequestData.client_phone}`} className="text-primary hover:underline">
                          {selectedRequestData.client_phone}
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <a href={`mailto:${selectedRequestData.client_email}`} className="text-primary hover:underline">
                          {selectedRequestData.client_email}
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Vehicle Info */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-primary" />
                      Vehicle Information
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-sm bg-secondary/50 p-3 rounded-lg">
                      <span className="text-muted-foreground">Make</span>
                      <span className="font-medium">{selectedRequestData.car_make}</span>
                      <span className="text-muted-foreground">Model</span>
                      <span className="font-medium">{selectedRequestData.car_model}</span>
                      <span className="text-muted-foreground">Year</span>
                      <span className="font-medium">{selectedRequestData.car_year}</span>
                      <span className="text-muted-foreground">License Plate</span>
                      <span className="font-mono font-medium">{selectedRequestData.license_plate}</span>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      Location
                    </h4>
                    <p className="text-sm bg-secondary/50 p-3 rounded-lg">{selectedRequestData.location_address}</p>
                    {selectedRequestData.location_lat && selectedRequestData.location_lng && (
                      <RequestLocationMap
                        latitude={Number(selectedRequestData.location_lat)}
                        longitude={Number(selectedRequestData.location_lng)}
                        clientName={selectedRequestData.client_name}
                        address={selectedRequestData.location_address}
                      />
                    )}
                  </div>

                  {/* Problem */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-primary" />
                      Problem Description
                    </h4>
                    <p className="text-sm text-muted-foreground bg-secondary/50 p-3 rounded-lg">
                      {selectedRequestData.problem_description}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-3 pt-4 border-t border-border">
                    {selectedRequestData.status === "pending" && (
                      <Button onClick={() => handleApproveRequest(selectedRequestData.id)}>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve Request
                      </Button>
                    )}

                    {selectedRequestData.status === "approved" && (
                      <div className="space-y-2">
                        <Select value={assigningMechanic} onValueChange={setAssigningMechanic}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a mechanic to assign" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableMechanics.map((mechanic) => (
                              <SelectItem key={mechanic.id} value={mechanic.id}>
                                {mechanic.profile?.full_name || "Unknown"} - ★ {mechanic.rating?.toFixed(1) || "N/A"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          onClick={() => handleAssignMechanic(selectedRequestData.id)}
                          disabled={!assigningMechanic}
                          className="w-full"
                        >
                          Assign Mechanic
                        </Button>
                      </div>
                    )}

                    {["pending", "approved", "assigned"].includes(selectedRequestData.status) && (
                      <Button
                        variant="destructive"
                        onClick={() => handleCancelRequest(selectedRequestData.id)}
                      >
                        Cancel Request
                      </Button>
                    )}
                  </div>

                  {/* Payment Panel */}
                  {selectedRequestData.status === "completed" && (
                    <div className="pt-4 border-t border-border space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-primary" />
                        Payment
                      </h4>
                      <div className="flex items-center justify-between bg-secondary/50 p-3 rounded-lg text-sm">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="font-bold text-primary flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          KES {((selectedRequestData as any).final_cost || (selectedRequestData as any).estimated_cost || 0).toLocaleString()}
                        </span>
                      </div>
                      {(selectedRequestData as any).payment_status === "paid" ? (
                        <div className="flex items-center gap-2 text-sm p-3 bg-green-500/10 rounded-lg border border-green-500/20 text-green-600">
                          <CheckCircle className="w-4 h-4" />
                          <span className="font-medium">Payment Confirmed</span>
                          {(selectedRequestData as any).payment_reference && (
                            <span className="text-muted-foreground ml-auto font-mono text-xs">{(selectedRequestData as any).payment_reference}</span>
                          )}
                        </div>
                      ) : (selectedRequestData as any).payment_status === "pending" ? (
                        <div className="space-y-2">
                          <div className="text-sm p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                            <p className="font-medium text-yellow-700">Payment Submitted by Client</p>
                            {(selectedRequestData as any).payment_reference && (
                              <p className="text-xs text-muted-foreground mt-1">
                                M-Pesa Ref: <span className="font-mono font-bold">{(selectedRequestData as any).payment_reference}</span>
                              </p>
                            )}
                          </div>
                          <Button
                            onClick={() => handleConfirmPayment(selectedRequestData.id)}
                            disabled={confirmingPayment}
                            className="w-full"
                          >
                            {confirmingPayment ? (
                              <><Calendar className="w-4 h-4 mr-2 animate-spin" />Confirming...</>
                            ) : (
                              <><CheckCircle className="w-4 h-4 mr-2" />Confirm Payment Received</>
                            )}
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">Awaiting client payment submission.</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card variant="glass">
                <CardContent className="p-8 text-center text-muted-foreground">
                  <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a request to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
