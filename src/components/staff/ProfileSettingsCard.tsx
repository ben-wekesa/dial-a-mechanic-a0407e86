/**
 * Profile block for admin and mechanic Settings: photo, name, phone, email
 * (read-only). Saves to the signed-in user's own profiles row.
 *
 *   <ProfileSettingsCard />
 */
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { Section } from "@/components/staff/Section";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80, "Use 80 characters or fewer"),
  phone: z
    .string()
    .trim()
    .max(20, "Use 20 characters or fewer")
    .regex(/^[0-9+\s()-]*$/, "Use numbers, spaces and + only")
    .optional(),
});

type Values = z.infer<typeof schema>;

export function ProfileSettingsCard({ description }: { description?: string }) {
  const { profile, user, refetchProfile } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: profile?.full_name ?? "", phone: profile?.phone ?? "" },
  });

  // The profile can arrive after the first render.
  const { reset } = form;
  useEffect(() => {
    reset({ fullName: profile?.full_name ?? "", phone: profile?.phone ?? "" });
  }, [profile?.full_name, profile?.phone, reset]);

  const onSubmit = async (values: Values) => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: values.fullName, phone: values.phone ? values.phone : null })
        .eq("id", user.id);
      if (error) throw error;
      await refetchProfile();
      toast({ title: "Profile saved" });
    } catch (error) {
      toast({
        title: "Could not save profile",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Profile" description={description ?? "Your name and phone number."} card>
      <div className="space-y-6">
        <AvatarUpload currentAvatarUrl={profile?.avatar_url} size="md" />
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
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
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="profile-email">Email</Label>
                <Input id="profile-email" value={profile?.email ?? user?.email ?? ""} readOnly disabled />
              </div>
            </div>
            <Button type="submit" disabled={saving || !form.formState.isDirty}>
              {saving && <Loader2 className="animate-spin" aria-hidden />}
              Save profile
            </Button>
          </form>
        </Form>
      </div>
    </Section>
  );
}
