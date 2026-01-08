import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  User,
  Bell,
  Shield,
  Globe,
  Save,
  Phone,
  Mail,
  MapPin,
  Loader2,
  Wrench,
  CheckCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { AvatarUpload } from "@/components/profile/AvatarUpload";

const profileSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function AdminSettings() {
  const { profile, user, refetchProfile, hasRole, refetchRoles } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isBecomingMechanic, setIsBecomingMechanic] = useState(false);
  
  const [businessSettings, setBusinessSettings] = useState({
    businessName: "Call A Mechanic",
    phone: "+254 700 000 000",
    email: "support@dialamechanic.co.ke",
    address: "Nairobi, Kenya",
    bookingMessage: "We take pride in treating your car like our own, no short cuts no guess work just honest, skilled work any where any time.",
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smsNotifications: true,
    newRequestAlert: true,
    mechanicAssignedAlert: true,
    jobCompletedAlert: true,
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.full_name || "",
      phone: profile?.phone || "",
    },
  });

  const onSubmitProfile = async (values: ProfileFormValues) => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: values.fullName,
          phone: values.phone || null,
        })
        .eq("id", user.id);

      if (error) throw error;

      await refetchProfile();

      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveBusinessSettings = () => {
    toast({
      title: "Settings Saved",
      description: "Business settings have been updated successfully.",
    });
  };

  const handleSaveNotifications = () => {
    toast({
      title: "Notifications Updated",
      description: "Notification preferences have been saved.",
    });
  };

  const handleBecomeMechanic = async () => {
    if (!user) return;
    
    setIsBecomingMechanic(true);
    try {
      // First, add mechanic role to user_roles
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: user.id,
          role: "mechanic" as const,
        });

      if (roleError) {
        if (roleError.code === "23505") {
          // Already has this role
          toast({
            title: "Already a Mechanic",
            description: "You already have the mechanic role.",
          });
          return;
        }
        throw roleError;
      }

      // Then, create entry in mechanics table
      const { error: mechanicError } = await supabase
        .from("mechanics")
        .insert({
          user_id: user.id,
          is_available: true,
          specializations: [],
        });

      if (mechanicError && mechanicError.code !== "23505") {
        throw mechanicError;
      }

      await refetchRoles();

      toast({
        title: "Success!",
        description: "You now have access to the Mechanic Portal. You can switch between Admin and Mechanic dashboards from the navigation menu.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add mechanic role",
        variant: "destructive",
      });
    } finally {
      setIsBecomingMechanic(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your admin preferences and business settings</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="business" className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">Business</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Profile Settings
                </CardTitle>
                <CardDescription>Update your personal information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar Upload */}
                <AvatarUpload currentAvatarUrl={profile?.avatar_url} size="lg" />

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmitProfile)} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <div className="flex items-center gap-2 h-10">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{profile?.email}</span>
                        </div>
                      </div>
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input type="tel" placeholder="+254 700 000 000" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Become a Mechanic Card */}
            <Card variant="elevated" className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-primary" />
                  Mechanic Access
                </CardTitle>
                <CardDescription>
                  As an admin, you can also access the mechanic portal to handle jobs directly
                </CardDescription>
              </CardHeader>
              <CardContent>
                {hasRole("mechanic") ? (
                  <div className="flex items-center gap-3 p-4 bg-success/10 rounded-lg border border-success/20">
                    <CheckCircle className="w-5 h-5 text-success" />
                    <div>
                      <p className="font-medium text-success">Mechanic Access Enabled</p>
                      <p className="text-sm text-muted-foreground">
                        You can access the Mechanic Dashboard from the navigation menu
                      </p>
                    </div>
                    <Badge variant="completed" className="ml-auto">Active</Badge>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Enable mechanic access to receive job assignments and access the mechanic portal. 
                      This will allow you to:
                    </p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                      <li>Receive job assignments</li>
                      <li>Track your location for clients</li>
                      <li>Update job status directly</li>
                      <li>View your job history</li>
                    </ul>
                    <Button 
                      onClick={handleBecomeMechanic} 
                      disabled={isBecomingMechanic}
                      className="mt-2"
                    >
                      {isBecomingMechanic ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Enabling...
                        </>
                      ) : (
                        <>
                          <Wrench className="w-4 h-4 mr-2" />
                          Enable Mechanic Access
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Business Settings */}
          <TabsContent value="business">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-primary" />
                  Business Settings
                </CardTitle>
                <CardDescription>Configure your business information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      value={businessSettings.businessName}
                      onChange={(e) => setBusinessSettings({ ...businessSettings, businessName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="businessPhone">
                      <Phone className="w-4 h-4 inline mr-1" />
                      Business Phone
                    </Label>
                    <Input
                      id="businessPhone"
                      value={businessSettings.phone}
                      onChange={(e) => setBusinessSettings({ ...businessSettings, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="businessEmail">
                      <Mail className="w-4 h-4 inline mr-1" />
                      Business Email
                    </Label>
                    <Input
                      id="businessEmail"
                      type="email"
                      value={businessSettings.email}
                      onChange={(e) => setBusinessSettings({ ...businessSettings, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="businessAddress">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      Business Address
                    </Label>
                    <Input
                      id="businessAddress"
                      value={businessSettings.address}
                      onChange={(e) => setBusinessSettings({ ...businessSettings, address: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bookingMessage">Booking Confirmation Message</Label>
                  <Textarea
                    id="bookingMessage"
                    rows={3}
                    value={businessSettings.bookingMessage}
                    onChange={(e) => setBusinessSettings({ ...businessSettings, bookingMessage: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    This message will be shown to customers after they book a service.
                  </p>
                </div>

                <Button onClick={handleSaveBusinessSettings}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Business Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  Notification Preferences
                </CardTitle>
                <CardDescription>Configure how you receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Notification Channels</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Email Notifications</p>
                        <p className="text-sm text-muted-foreground">Receive updates via email</p>
                      </div>
                      <Switch
                        checked={notifications.emailNotifications}
                        onCheckedChange={(checked) =>
                          setNotifications({ ...notifications, emailNotifications: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">SMS Notifications</p>
                        <p className="text-sm text-muted-foreground">Receive updates via SMS</p>
                      </div>
                      <Switch
                        checked={notifications.smsNotifications}
                        onCheckedChange={(checked) =>
                          setNotifications({ ...notifications, smsNotifications: checked })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Alert Types</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">New Request Alerts</p>
                        <p className="text-sm text-muted-foreground">Get notified when a new request is submitted</p>
                      </div>
                      <Switch
                        checked={notifications.newRequestAlert}
                        onCheckedChange={(checked) =>
                          setNotifications({ ...notifications, newRequestAlert: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Mechanic Assigned</p>
                        <p className="text-sm text-muted-foreground">Get notified when a mechanic is assigned</p>
                      </div>
                      <Switch
                        checked={notifications.mechanicAssignedAlert}
                        onCheckedChange={(checked) =>
                          setNotifications({ ...notifications, mechanicAssignedAlert: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Job Completed</p>
                        <p className="text-sm text-muted-foreground">Get notified when a job is completed</p>
                      </div>
                      <Switch
                        checked={notifications.jobCompletedAlert}
                        onCheckedChange={(checked) =>
                          setNotifications({ ...notifications, jobCompletedAlert: checked })
                        }
                      />
                    </div>
                  </div>
                </div>

                <Button onClick={handleSaveNotifications}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Notification Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security">
            <Card variant="elevated">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Security Settings
                </CardTitle>
                <CardDescription>Manage your account security</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Change Password</h4>
                  <div className="grid gap-4 max-w-md">
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <Input id="currentPassword" type="password" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input id="newPassword" type="password" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <Input id="confirmPassword" type="password" />
                    </div>
                    <Button className="w-fit">Update Password</Button>
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t border-border">
                  <h4 className="font-medium">Two-Factor Authentication</h4>
                  <p className="text-sm text-muted-foreground">
                    Add an extra layer of security to your account by enabling two-factor authentication.
                  </p>
                  <Button variant="outline">Enable 2FA</Button>
                </div>

                <div className="space-y-4 pt-6 border-t border-border">
                  <h4 className="font-medium text-destructive">Danger Zone</h4>
                  <p className="text-sm text-muted-foreground">
                    Once you delete your account, there is no going back. Please be certain.
                  </p>
                  <Button variant="destructive">Delete Account</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
