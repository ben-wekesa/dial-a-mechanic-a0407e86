/**
 * Client settings (/settings): profile (photo, name, phone), notifications,
 * theme and sign out.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ClientLayout } from "@/components/layout/ClientLayout";
import { ThemeSwitch } from "@/components/layout/ThemeSwitch";
import { PageHeader } from "@/components/shared/PageHeader";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { NotificationPreferences } from "@/components/notifications/NotificationPreferences";
import { isPlausiblePhone } from "@/components/services/requestForm";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || isPlausiblePhone(value), "Enter a valid phone number, for example 0712 345 678."),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ClientSettings() {
  const { profile, user, refetchProfile, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: profile?.full_name || "", phone: profile?.phone || "" },
  });

  // The profile may load after the first render; fill the form when it does.
  const { reset } = form;
  useEffect(() => {
    if (profile) reset({ fullName: profile.full_name || "", phone: profile.phone || "" });
  }, [profile, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: values.fullName, phone: values.phone || null })
        .eq("id", user.id);
      if (error) throw error;
      await refetchProfile();
      toast({ title: "Profile saved" });
    } catch (error) {
      toast({
        title: "Could not save your profile",
        description: error instanceof Error ? error.message : "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <ClientLayout>
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Settings" description="Your profile, notifications and how the app looks." />

        <div className="space-y-6">
          <Panel title="Profile">
            <AvatarUpload currentAvatarUrl={profile?.avatar_url} size="lg" />

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full name</FormLabel>
                      <FormControl>
                        <Input autoComplete="name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="07XX XXX XXX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Email</p>
                  <p className="break-all text-sm text-muted-foreground">{profile?.email || user?.email}</p>
                  <p className="text-xs text-muted-foreground">To change your email, contact support.</p>
                </div>
                <Button type="submit" disabled={saving || !form.formState.isDirty}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {saving ? "Saving" : "Save changes"}
                </Button>
              </form>
            </Form>
          </Panel>

          <NotificationPreferences />

          <Panel title="Appearance" description="System follows your phone or computer setting.">
            <ThemeSwitch className="max-w-full flex-wrap" />
          </Panel>

          <Panel title="Sign out" description="You can log back in any time with your email and password.">
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" aria-hidden />
              Sign out
            </Button>
          </Panel>
        </div>
      </div>
    </ClientLayout>
  );
}

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div>
        <h2 className="text-base font-bold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
