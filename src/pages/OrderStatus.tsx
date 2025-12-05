import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Clock, 
  CheckCircle, 
  User, 
  MapPin, 
  Car, 
  Phone,
  Wrench,
  Navigation
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

// Mock data for demonstration
const mockOrders = [
  {
    id: "ORD-001",
    serviceType: "Emergency Rescue",
    status: "in-progress",
    statusLabel: "In Progress",
    vehicle: { make: "Toyota", model: "Camry", year: "2020", plate: "ABC-1234" },
    location: "123 Main Street, Downtown",
    createdAt: "2024-01-15 14:30",
    mechanic: {
      name: "Mike Johnson",
      phone: "+1 234 567 890",
      rating: 4.9,
      eta: "10 minutes",
      location: { lat: 40.7128, lng: -74.006 },
    },
  },
  {
    id: "ORD-002",
    serviceType: "Regular Service",
    status: "pending",
    statusLabel: "Pending Approval",
    vehicle: { make: "Honda", model: "Civic", year: "2019", plate: "XYZ-5678" },
    location: "456 Oak Avenue, Midtown",
    createdAt: "2024-01-15 10:00",
    mechanic: null,
  },
  {
    id: "ORD-003",
    serviceType: "Tire Service",
    status: "completed",
    statusLabel: "Completed",
    vehicle: { make: "Ford", model: "F-150", year: "2021", plate: "DEF-9012" },
    location: "789 Pine Road, Uptown",
    createdAt: "2024-01-14 16:45",
    mechanic: {
      name: "Sarah Williams",
      phone: "+1 345 678 901",
      rating: 4.8,
      eta: null,
      location: null,
    },
  },
];

const statusConfig = {
  pending: { variant: "pending" as const, icon: Clock },
  approved: { variant: "warning" as const, icon: CheckCircle },
  assigned: { variant: "inProgress" as const, icon: User },
  "in-progress": { variant: "inProgress" as const, icon: Wrench },
  completed: { variant: "completed" as const, icon: CheckCircle },
};

const statusSteps = ["Pending", "Approved", "Mechanic Assigned", "In Progress", "Completed"];

function getStepIndex(status: string) {
  const mapping: Record<string, number> = {
    pending: 0,
    approved: 1,
    assigned: 2,
    "in-progress": 3,
    completed: 4,
  };
  return mapping[status] ?? 0;
}

export default function OrderStatus() {
  const [selectedOrder, setSelectedOrder] = useState(mockOrders[0]);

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

          <div className="grid lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {/* Orders List */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-4"
            >
              <h2 className="font-semibold text-lg">Your Orders</h2>
              {mockOrders.map((order) => {
                const StatusIcon = statusConfig[order.status as keyof typeof statusConfig]?.icon || Clock;
                return (
                  <Card
                    key={order.id}
                    variant={selectedOrder.id === order.id ? "elevated" : "default"}
                    className={`cursor-pointer transition-all ${
                      selectedOrder.id === order.id ? "border-primary/50" : ""
                    }`}
                    onClick={() => setSelectedOrder(order)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm text-muted-foreground">
                              {order.id}
                            </span>
                            <Badge variant={statusConfig[order.status as keyof typeof statusConfig]?.variant}>
                              {order.statusLabel}
                            </Badge>
                          </div>
                          <h3 className="font-medium">{order.serviceType}</h3>
                          <p className="text-sm text-muted-foreground">
                            {order.vehicle.make} {order.vehicle.model}
                          </p>
                        </div>
                        <StatusIcon className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </motion.div>

            {/* Order Details */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-2 space-y-6"
            >
              {/* Progress Tracker */}
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle>Order Progress</CardTitle>
                  <CardDescription>
                    Order {selectedOrder.id} • Created {selectedOrder.createdAt}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between relative">
                    <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
                    <div
                      className="absolute top-4 left-0 h-0.5 bg-primary transition-all duration-500"
                      style={{
                        width: `${(getStepIndex(selectedOrder.status) / (statusSteps.length - 1)) * 100}%`,
                      }}
                    />
                    {statusSteps.map((step, idx) => {
                      const isActive = idx <= getStepIndex(selectedOrder.status);
                      const isCurrent = idx === getStepIndex(selectedOrder.status);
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

              {/* Details Grid */}
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Vehicle Info */}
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
                      <span>{selectedOrder.vehicle.make}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Model</span>
                      <span>{selectedOrder.vehicle.model}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Year</span>
                      <span>{selectedOrder.vehicle.year}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Plate</span>
                      <span className="font-mono">{selectedOrder.vehicle.plate}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Location */}
                <Card variant="glass">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      Location
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                      {selectedOrder.location}
                    </p>
                    <Button variant="outline" size="sm" className="w-full">
                      <Navigation className="w-4 h-4 mr-2" />
                      Open in Maps
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Mechanic Info */}
              {selectedOrder.mechanic && (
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
                        <h3 className="font-semibold text-lg">{selectedOrder.mechanic.name}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>★ {selectedOrder.mechanic.rating} Rating</span>
                          {selectedOrder.mechanic.eta && (
                            <span className="text-primary font-medium">
                              ETA: {selectedOrder.mechanic.eta}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button variant="outline" asChild>
                        <a href={`tel:${selectedOrder.mechanic.phone}`}>
                          <Phone className="w-4 h-4 mr-2" />
                          Call
                        </a>
                      </Button>
                    </div>

                    {/* Map Placeholder */}
                    {selectedOrder.status === "in-progress" && selectedOrder.mechanic.location && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-border">
                        <div className="h-48 bg-muted flex items-center justify-center">
                          <div className="text-center">
                            <MapPin className="w-8 h-8 text-primary mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">
                              Real-time map tracking
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Connect backend to enable
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
