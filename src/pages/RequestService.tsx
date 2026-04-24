import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Car, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  FileText, 
  CheckCircle,
  Loader2,
  Siren,
  Home,
  Wrench,
  LogIn
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useServiceRequests } from "@/hooks/useServiceRequests";
import type { Database } from "@/integrations/supabase/types";

type ServiceType = Database["public"]["Enums"]["service_type"];

const serviceTypes: { value: ServiceType; label: string }[] = [
  { value: "emergency_rescue", label: "Emergency Rescue" },
  { value: "repair_at_home", label: "Repair at Home" },
  { value: "normal_service", label: "Normal Service" },
];

export default function RequestService() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, loading: authLoading } = useAuth();
  const { createRequest } = useServiceRequests();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);

  const getInitialServiceType = (): ServiceType => {
    const param = searchParams.get("service");
    if (param === "emergency") return "emergency_rescue";
    if (param === "home-repair") return "repair_at_home";
    if (param === "regular-service") return "normal_service";
    return "normal_service";
  };

  const [formData, setFormData] = useState({
    serviceType: getInitialServiceType(),
    carMake: "",
    carModel: "",
    carYear: "",
    licensePlate: "",
    location: "",
    name: profile?.full_name || "",
    phone: profile?.phone || "",
    email: profile?.email || "",
    description: "",
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Update form when profile loads
  useEffect(() => {
    if (profile) {
      setFormData(prev => ({
        ...prev,
        name: profile.full_name || prev.name,
        phone: profile.phone || prev.phone,
        email: profile.email || prev.email,
      }));
    }
  }, [profile]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleGetLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setLocationCoords({ lat: latitude, lng: longitude });
          handleChange("location", `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          toast({
            title: "Location detected",
            description: "Your current location has been added.",
          });
        },
        () => {
          toast({
            title: "Location access denied",
            description: "Please enter your address manually.",
            variant: "destructive",
          });
        }
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Login Required",
        description: "Please login to submit a service request.",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }

    setIsSubmitting(true);

    try {
      const requestData = {
        client_id: user.id,
        client_name: formData.name,
        client_email: formData.email,
        client_phone: formData.phone,
        service_type: formData.serviceType,
        car_make: formData.carMake.trim() || null,
        car_model: formData.carModel.trim() || null,
        car_year: formData.carYear ? parseInt(formData.carYear, 10) : null,
        license_plate: formData.licensePlate.trim() || null,
        location_address: formData.location,
        location_lat: locationCoords?.lat || null,
        location_lng: locationCoords?.lng || null,
        problem_description: formData.description.trim() || null,
      };

      const newRequest = await createRequest.mutateAsync(requestData);
      
      if (newRequest) {
        setCreatedRequestId(newRequest.id);
        setIsSuccess(true);
        toast({
          title: "Request Submitted!",
          description: "We'll contact you shortly to confirm your service.",
        });
      }
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "There was an error submitting your request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-lg mx-auto text-center"
            >
              <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-success" />
              </div>
              <h1 className="text-3xl font-bold mb-4">Request Submitted!</h1>
              <p className="text-muted-foreground mb-4">
                Thank you for choosing Call A Mechanic. Your request has been received and our team will contact you shortly to confirm your service.
              </p>
              <p className="text-primary italic text-sm mb-8 border-l-2 border-primary pl-4 py-2 bg-primary/5 rounded-r-lg">
                "We take pride in treating your car like our own, no shortcuts, no guesswork — just honest, skilled work anywhere, anytime."
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate("/orders")}>
                  Track Your Order
                </Button>
                <Button variant="outline" onClick={() => navigate("/")}>
                  Back to Home
                </Button>
              </div>
            </motion.div>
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
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-8"
            >
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                Request a <span className="text-gradient">Mechanic</span>
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Fill out the form below and we'll dispatch a qualified mechanic to your location.
              </p>
            </motion.div>

            {!user && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <Card variant="glass" className="border-primary/20">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <LogIn className="w-5 h-5 text-primary" />
                      <p className="text-sm">Login to auto-fill your details and track your orders</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate("/login")}>
                      Login
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="grid gap-6">
                {/* Service Type Selection */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Wrench className="w-5 h-5 text-primary" />
                        Service Type
                      </CardTitle>
                      <CardDescription>
                        Select the type of service you need
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Select
                        value={formData.serviceType}
                        onValueChange={(value) => handleChange("serviceType", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                        <SelectContent>
                          {serviceTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Car Details */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Car className="w-5 h-5 text-primary" />
                        Vehicle Information
                      </CardTitle>
                      <CardDescription>
                        Tell us about your vehicle
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="carMake">Make</Label>
                        <Input
                          id="carMake"
                          placeholder="e.g., Toyota"
                          value={formData.carMake}
                          onChange={(e) => handleChange("carMake", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="carModel">Model</Label>
                        <Input
                          id="carModel"
                          placeholder="e.g., Camry"
                          value={formData.carModel}
                          onChange={(e) => handleChange("carModel", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="carYear">Year</Label>
                        <Input
                          id="carYear"
                          type="number"
                          placeholder="e.g., 2020"
                          value={formData.carYear}
                          onChange={(e) => handleChange("carYear", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="licensePlate">License Plate</Label>
                        <Input
                          id="licensePlate"
                          placeholder="e.g., ABC-1234"
                          value={formData.licensePlate}
                          onChange={(e) => handleChange("licensePlate", e.target.value)}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Location */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-primary" />
                        Service Location
                      </CardTitle>
                      <CardDescription>
                        Where should the mechanic come?
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="location">Address or Coordinates</Label>
                        <div className="flex gap-2">
                          <Input
                            id="location"
                            placeholder="e.g. Westlands, Nairobi or Mombasa Road, Kenya"
                            value={formData.location}
                            onChange={(e) => handleChange("location", e.target.value)}
                            required
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            onClick={handleGetLocation}
                            className="btn-glow-orange bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
                          >
                            <MapPin className="w-4 h-4 mr-2" />
                            Detect
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Contact Information */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5 text-primary" />
                        Contact Information
                      </CardTitle>
                      <CardDescription>
                        How can we reach you?
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          placeholder="John Doe"
                          value={formData.name}
                          onChange={(e) => handleChange("name", e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="+254 7XX XXX XXX"
                          value={formData.phone}
                          onChange={(e) => handleChange("phone", e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="john@example.com"
                          value={formData.email}
                          onChange={(e) => handleChange("email", e.target.value)}
                          required
                        />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Description */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <Card variant="elevated">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" />
                        Problem Description
                      </CardTitle>
                      <CardDescription>
                        Describe the issue you're experiencing
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Textarea
                        placeholder="Please describe the problem with your vehicle in detail. Include any warning lights, unusual sounds, or other symptoms..."
                        rows={4}
                        value={formData.description}
                        onChange={(e) => handleChange("description", e.target.value)}
                      />
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Submit Button */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <Button
                    type="submit"
                    variant="hero"
                    size="xl"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Submitting Request...
                      </>
                    ) : (
                      "Submit Request"
                    )}
                  </Button>
                </motion.div>
              </div>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}