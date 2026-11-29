import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Wrench,
  MapPin,
  Phone,
  Clock,
  CheckCircle,
  Play,
  Square,
  Navigation,
  User,
  Car,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMechanicJobs, useUpdateRequest } from "@/hooks/useServiceRequests";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import { useAuth } from "@/hooks/useAuth";
import { LeafletMap } from "@/components/map/LeafletMap";
import { MechanicLayout } from "@/components/layout/MechanicLayout";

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

export default function MechanicDashboard() {
  const { requests, isLoading } = useMechanicJobs();
  const updateRequest = useUpdateRequest();
  const { isTracking, startTracking, stopTracking } = useMechanicLocation();
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);

  const activeRequests = requests?.filter((r) => ["assigned", "in_progress"].includes(r.status)) || [];
  const completedRequests = requests?.filter((r) => r.status === "completed") || [];

  const selectedRequestData = requests?.find((r) => r.id === selectedRequest);

  const handleStartJob = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "in_progress", started_at: new Date().toISOString() },
    });
    startTracking(requestId);
  };

  const handleCompleteJob = async (requestId: string) => {
    await updateRequest.mutateAsync({
      id: requestId,
      updates: { status: "completed", completed_at: new Date().toISOString() },
    });
    stopTracking();
  };

  return (
    <MechanicLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Mechanic Dashboard</h1>
            <p className="text-muted-foreground">View and manage your assigned jobs</p>
          </div>
          {isTracking && (
            <Badge variant="inProgress" className="animate-pulse">
              <Navigation className="w-3 h-3 mr-1" />
              Tracking Active
            </Badge>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{activeRequests.length}</p>
                  <p className="text-xs text-muted-foreground">Active Jobs</p>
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
                  <p className="text-2xl font-bold">{completedRequests.length}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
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
                  <p className="text-2xl font-bold">{requests?.length || 0}</p>
                  <p className="text-xs text-muted-foreground">Total Jobs</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="active" className="space-y-4">
          <TabsList>
            <TabsTrigger value="active">Active Jobs ({activeRequests.length})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({completedRequests.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeRequests.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No active jobs at the moment
                </CardContent>
              </Card>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Jobs List */}
                <div className="space-y-4">
                  {activeRequests.map((request) => (
                    <Card
                      key={request.id}
                      variant={selectedRequest === request.id ? "elevated" : "default"}
                      className={`cursor-pointer transition-all ${
                        selectedRequest === request.id ? "border-primary/50" : ""
                      }`}
                      onClick={() => setSelectedRequest(request.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2">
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
                            </div>
                            <h3 className="font-medium">{request.client_name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {request.car_year} {request.car_make} {request.car_model}
                            </p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {request.location_address}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                          {request.status === "assigned" && (
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartJob(request.id);
                              }}
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Start Job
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
                              Call
                            </a>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Map & Details */}
                <div className="space-y-4">
                  {selectedRequestData ? (
                    <>
                      <Card variant="elevated">
                        <CardHeader>
                          <CardTitle>Job Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2">
                              <User className="w-4 h-4 text-primary" />
                              Client
                            </h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <span className="text-muted-foreground">Name</span>
                              <span>{selectedRequestData.client_name}</span>
                              <span className="text-muted-foreground">Phone</span>
                              <span>{selectedRequestData.client_phone}</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2">
                              <Car className="w-4 h-4 text-primary" />
                              Vehicle
                            </h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <span className="text-muted-foreground">Vehicle</span>
                              <span>
                                {selectedRequestData.car_year} {selectedRequestData.car_make}{" "}
                                {selectedRequestData.car_model}
                              </span>
                              <span className="text-muted-foreground">Plate</span>
                              <span className="font-mono">{selectedRequestData.license_plate}</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <h4 className="font-medium">Problem</h4>
                            <p className="text-sm text-muted-foreground">
                              {selectedRequestData.problem_description}
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      {selectedRequestData.location_lat && selectedRequestData.location_lng && (
                        <Card variant="glass">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base">Location</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <LeafletMap
                              center={[
                                selectedRequestData.location_lat,
                                selectedRequestData.location_lng,
                              ]}
                              zoom={15}
                              className="h-48"
                              markers={[
                                {
                                  position: [
                                    selectedRequestData.location_lat,
                                    selectedRequestData.location_lng,
                                  ],
                                  popup: selectedRequestData.location_address,
                                  icon: "client",
                                },
                              ]}
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full mt-2"
                              asChild
                            >
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRequestData.location_lat},${selectedRequestData.location_lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Navigation className="w-4 h-4 mr-2" />
                                Get Directions
                              </a>
                            </Button>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  ) : (
                    <Card variant="glass">
                      <CardContent className="p-8 text-center text-muted-foreground">
                        Select a job to view details and map
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedRequests.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No completed jobs yet
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedRequests.map((request) => (
                  <Card key={request.id} variant="glass">
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge variant="completed">Completed</Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(request.completed_at!).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-medium">{request.client_name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {request.car_year} {request.car_make} {request.car_model}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {serviceTypeLabels[request.service_type]}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MechanicLayout>
  );
}
