import { useState } from "react";
import {
  User,
  Phone,
  Mail,
  Star,
  Wrench,
  MapPin,
  Search,
  Plus,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMechanics } from "@/hooks/useMechanics";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { LeafletMap } from "@/components/map/LeafletMap";
import { CreateMechanicDialog } from "@/components/admin/CreateMechanicDialog";

export default function AdminMechanics() {
  const { mechanics, isLoading } = useMechanics();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMechanic, setSelectedMechanic] = useState<string | null>(null);

  const filteredMechanics = mechanics?.filter((mechanic) => {
    const name = mechanic.profile?.full_name?.toLowerCase() || "";
    const email = mechanic.profile?.email?.toLowerCase() || "";
    const specs = mechanic.specializations?.join(" ").toLowerCase() || "";
    const query = searchQuery.toLowerCase();
    return name.includes(query) || email.includes(query) || specs.includes(query);
  });

  const selectedMechanicData = mechanics?.find((m) => m.id === selectedMechanic);

  const stats = {
    total: mechanics?.length || 0,
    available: mechanics?.filter((m) => m.is_available).length || 0,
    busy: mechanics?.filter((m) => !m.is_available).length || 0,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Mechanics</h1>
            <p className="text-muted-foreground">Manage and track all mechanics</p>
          </div>
          <CreateMechanicDialog>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Mechanic
            </Button>
          </CreateMechanicDialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card variant="glass">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Total Mechanics</p>
            </CardContent>
          </Card>
          <Card variant="glass">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-success">{stats.available}</p>
              <p className="text-sm text-muted-foreground">Available</p>
            </CardContent>
          </Card>
          <Card variant="glass">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-warning">{stats.busy}</p>
              <p className="text-sm text-muted-foreground">Busy</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or specialization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Mechanics List */}
          <div className="lg:col-span-2 space-y-4">
            {isLoading ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">Loading...</CardContent></Card>
            ) : filteredMechanics?.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No mechanics found</CardContent></Card>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {filteredMechanics?.map((mechanic) => (
                  <Card
                    key={mechanic.id}
                    variant={selectedMechanic === mechanic.id ? "elevated" : "default"}
                    className={`cursor-pointer transition-all ${
                      selectedMechanic === mechanic.id ? "border-primary/50 ring-1 ring-primary/20" : ""
                    }`}
                    onClick={() => setSelectedMechanic(mechanic.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {mechanic.profile?.avatar_url ? (
                            <img
                              src={mechanic.profile.avatar_url}
                              alt={mechanic.profile.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <User className="w-7 h-7 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold truncate">{mechanic.profile?.full_name || "Unknown"}</h3>
                            {mechanic.is_available ? (
                              <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-warning flex-shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                            <span className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-primary fill-primary" />
                              {mechanic.rating?.toFixed(1) || "N/A"}
                            </span>
                            <span>{mechanic.total_jobs || 0} jobs</span>
                          </div>
                          {mechanic.specializations && mechanic.specializations.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {mechanic.specializations.slice(0, 2).map((spec) => (
                                <Badge key={spec} variant="secondary" className="text-xs">
                                  {spec}
                                </Badge>
                              ))}
                              {mechanic.specializations.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{mechanic.specializations.length - 2}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Selected Mechanic Details */}
          <div className="space-y-4">
            {selectedMechanicData ? (
              <>
                <Card variant="elevated">
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        {selectedMechanicData.profile?.avatar_url ? (
                          <img
                            src={selectedMechanicData.profile.avatar_url}
                            alt={selectedMechanicData.profile.full_name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <User className="w-8 h-8 text-primary" />
                        )}
                      </div>
                      <div>
                        <CardTitle>{selectedMechanicData.profile?.full_name || "Unknown"}</CardTitle>
                        <CardDescription>
                          <Badge variant={selectedMechanicData.is_available ? "completed" : "warning"}>
                            {selectedMechanicData.is_available ? "Available" : "Busy"}
                          </Badge>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-secondary/50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold flex items-center justify-center gap-1">
                          <Star className="w-5 h-5 text-primary fill-primary" />
                          {selectedMechanicData.rating?.toFixed(1) || "N/A"}
                        </p>
                        <p className="text-xs text-muted-foreground">Rating</p>
                      </div>
                      <div className="bg-secondary/50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold">{selectedMechanicData.total_jobs || 0}</p>
                        <p className="text-xs text-muted-foreground">Total Jobs</p>
                      </div>
                    </div>

                    {/* Contact */}
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Contact</h4>
                      {selectedMechanicData.profile?.phone && (
                        <a
                          href={`tel:${selectedMechanicData.profile.phone}`}
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                        >
                          <Phone className="w-4 h-4" />
                          {selectedMechanicData.profile.phone}
                        </a>
                      )}
                      {selectedMechanicData.profile?.email && (
                        <a
                          href={`mailto:${selectedMechanicData.profile.email}`}
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                        >
                          <Mail className="w-4 h-4" />
                          {selectedMechanicData.profile.email}
                        </a>
                      )}
                    </div>

                    {/* Specializations */}
                    {selectedMechanicData.specializations && selectedMechanicData.specializations.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Specializations</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedMechanicData.specializations.map((spec) => (
                            <Badge key={spec} variant="secondary">
                              <Wrench className="w-3 h-3 mr-1" />
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-4 border-t border-border">
                      {selectedMechanicData.profile?.phone && (
                        <Button variant="outline" className="flex-1" asChild>
                          <a href={`tel:${selectedMechanicData.profile.phone}`}>
                            <Phone className="w-4 h-4 mr-2" />
                            Call
                          </a>
                        </Button>
                      )}
                      <Button variant="outline" className="flex-1">
                        <MapPin className="w-4 h-4 mr-2" />
                        Locate
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Mini Map */}
                <Card variant="glass">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Live Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <LeafletMap
                      center={[-1.2921, 36.8219]}
                      zoom={13}
                      className="h-48 rounded-lg"
                    />
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card variant="glass">
                <CardContent className="p-8 text-center text-muted-foreground">
                  <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a mechanic to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
