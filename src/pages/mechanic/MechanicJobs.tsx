import { useState } from "react";
import {
  MapPin,
  Phone,
  Clock,
  CheckCircle,
  Play,
  Navigation,
  User,
  Car,
  AlertTriangle,
  Route,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useServiceRequests } from "@/hooks/useServiceRequests";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import { LeafletMap } from "@/components/map/LeafletMap";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { notifyJobCompleted } from "@/services/notificationService";

const statusConfig: Record<string, { variant: "pending" | "warning" | "inProgress" | "completed"; label: string }> = {
  assigned: { variant: "warning", label: "Assigned" },
  in_progress: { variant: "inProgress", label: "In Progress" },
  completed: { variant: "completed", label: "Completed" },
};

const serviceTypeLabels: Record<string, string> = {
  emergency_rescue: "Emergency Rescue",
  repair_at_home: "Repair at Home",
  normal_service: "Normal Service",
};

export default function MechanicJobs() {
  const { requests, isLoading, updateRequest } = useServiceRequests();
  const { isTracking, startTracking, stopTracking, location: mechanicLocation } = useMechanicLocation();
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);

  const activeRequests = requests?.filter((r) => ["assigned", "in_progress"].includes(r.status)) || [];
  const selectedRequestData = requests?.find((r) => r.id === selectedRequest);

  const handleStartJob = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "in_progress", started_at: new Date().toISOString() },
    });
    startTracking(requestId);
  };

  const handleCompleteJob = async (requestId: string) => {
    const completed = await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "completed", completed_at: new Date().toISOString() },
    });
    stopTracking();
    if (completed) {
      notifyJobCompleted(
        completed.client_id,
        completed.mechanic_id || "",
        completed.id,
        completed.final_cost ?? undefined
      );
    }
  };

  // Get mechanic's current position for route display
  const mechanicPositionTuple: [number, number] | undefined = mechanicLocation
    ? [mechanicLocation.latitude, mechanicLocation.longitude]
    : undefined;

  // Get client position for route display
  const clientPositionTuple: [number, number] | undefined = 
    selectedRequestData?.location_lat && selectedRequestData?.location_lng
      ? [selectedRequestData.location_lat, selectedRequestData.location_lng]
      : undefined;

  return (
    <MechanicLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Jobs</h1>
            <p className="text-muted-foreground">View and manage your assigned jobs</p>
          </div>
          {isTracking && (
            <Badge variant="inProgress" className="animate-pulse">
              <Navigation className="w-3 h-3 mr-1" />
              Location Tracking Active
            </Badge>
          )}
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Loading jobs...
            </CardContent>
          </Card>
        ) : activeRequests.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <Clock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No Active Jobs</h3>
              <p className="text-muted-foreground">
                You don't have any assigned jobs at the moment. New jobs will appear here when assigned by admin.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Jobs List */}
            <div className="space-y-4">
              <h2 className="font-semibold">Active Jobs ({activeRequests.length})</h2>
              {activeRequests.map((request) => (
                <Card
                  key={request.id}
                  variant={selectedRequest === request.id ? "elevated" : "default"}
                  className={`cursor-pointer transition-all ${
                    selectedRequest === request.id ? "border-primary/50 ring-1 ring-primary/20" : ""
                  }`}
                  onClick={() => setSelectedRequest(request.id)}
                >
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={statusConfig[request.status]?.variant || "pending"}>
                            {statusConfig[request.status]?.label}
                          </Badge>
                          {request.service_type === "emergency_rescue" && (
                            <Badge variant="destructive">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Emergency
                            </Badge>
                          )}
                          <Badge variant="secondary">
                            {serviceTypeLabels[request.service_type]}
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-semibold">{request.client_name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {request.car_year} {request.car_make} {request.car_model} • {request.license_plate}
                        </p>
                      </div>

                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{request.location_address}</span>
                      </p>

                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3 flex-shrink-0" />
                        Requested: {format(new Date(request.created_at), "MMM d, yyyy 'at' HH:mm")}
                      </p>

                      <div className="flex gap-2 pt-2">
                        {request.status === "assigned" && (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartJob(request.id);
                            }}
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Accept & Start
                          </Button>
                        )}
                        {request.status === "in_progress" && (
                          <Button
                            size="sm"
                            variant="hero"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCompleteJob(request.id);
                            }}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Complete Job
                          </Button>
                        )}
                        <Button size="sm" variant="outline" asChild>
                          <a href={`tel:${request.client_phone}`} onClick={(e) => e.stopPropagation()}>
                            <Phone className="w-4 h-4 mr-2" />
                            Call Client
                          </a>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Map & Details */}
            <div className="space-y-4">
              {selectedRequestData ? (
                <>
                  {/* Map with Route */}
                  {selectedRequestData.location_lat && selectedRequestData.location_lng && (
                    <Card variant="glass">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Route className="w-4 h-4 text-primary" />
                          Route to Client
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <LeafletMap
                          center={[
                            selectedRequestData.location_lat,
                            selectedRequestData.location_lng,
                          ]}
                          zoom={13}
                          className="h-64 rounded-lg"
                          clientPosition={clientPositionTuple}
                          mechanicPosition={mechanicPositionTuple}
                          markers={[
                            {
                              position: [
                                selectedRequestData.location_lat,
                                selectedRequestData.location_lng,
                              ],
                              popup: `Client: ${selectedRequestData.client_name}\n${selectedRequestData.location_address}`,
                              icon: "client",
                            },
                          ]}
                        />
                        <div className="flex gap-2 mt-3">
                          <Button
                            variant="default"
                            size="sm"
                            className="flex-1"
                            asChild
                          >
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRequestData.location_lat},${selectedRequestData.location_lng}&travelmode=driving`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Navigation className="w-4 h-4 mr-2" />
                              Open in Google Maps
                            </a>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            asChild
                          >
                            <a
                              href={`https://waze.com/ul?ll=${selectedRequestData.location_lat},${selectedRequestData.location_lng}&navigate=yes`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Open in Waze
                            </a>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Job Details */}
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle>Job Details</CardTitle>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        Submitted: {format(new Date(selectedRequestData.created_at), "EEEE, MMM d yyyy 'at' HH:mm")}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium flex items-center gap-2">
                          <User className="w-4 h-4 text-primary" />
                          Client Information
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-sm bg-secondary/30 p-3 rounded-lg">
                          <span className="text-muted-foreground">Name</span>
                          <span className="font-medium">{selectedRequestData.client_name}</span>
                          <span className="text-muted-foreground">Phone</span>
                          <a href={`tel:${selectedRequestData.client_phone}`} className="font-medium text-primary hover:underline">
                            {selectedRequestData.client_phone}
                          </a>
                          <span className="text-muted-foreground">Email</span>
                          <span className="font-medium truncate">{selectedRequestData.client_email}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium flex items-center gap-2">
                          <Car className="w-4 h-4 text-primary" />
                          Vehicle Information
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-sm bg-secondary/30 p-3 rounded-lg">
                          <span className="text-muted-foreground">Vehicle</span>
                          <span className="font-medium">
                            {selectedRequestData.car_year} {selectedRequestData.car_make} {selectedRequestData.car_model}
                          </span>
                          <span className="text-muted-foreground">License Plate</span>
                          <span className="font-mono font-medium">{selectedRequestData.license_plate}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium">Problem Description</h4>
                        <p className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-lg">
                          {selectedRequestData.problem_description}
                        </p>
                      </div>

                      {selectedRequestData.estimated_cost && (
                        <div className="flex items-center justify-between bg-primary/10 p-3 rounded-lg">
                          <span className="text-sm font-medium">Estimated Cost</span>
                          <span className="font-bold text-primary">
                            KES {selectedRequestData.estimated_cost.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card variant="glass">
                  <CardContent className="p-12 text-center text-muted-foreground">
                    <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Select a job to view details and navigation</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </MechanicLayout>
  );
}
