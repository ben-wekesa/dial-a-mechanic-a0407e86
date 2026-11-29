import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Wrench } from "lucide-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { InfoRow, Section } from "@/components/staff/Section";
import { ProfileSettingsCard } from "@/components/staff/ProfileSettingsCard";
import { AppearanceCard } from "@/components/staff/AppearanceCard";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { myMechanicKey } from "@/hooks/useServiceRequests";
import { supabase } from "@/integrations/supabase/client";
import { site } from "@/config/site";

const UNIQUE_VIOLATION = "23505";

export default function AdminSettings() {
  return (
    <AdminLayout>
      <PageHeader title="Settings" description="Your profile, appearance and business details." />
      <div className="max-w-3xl space-y-6">
        <ProfileSettingsCard />
        <AppearanceCard />
        <BusinessDetails />
        <MechanicAccess />
      </div>
    </AdminLayout>
  );
}

/** Read-only: these values live in src/config/site.ts and are not stored in the database. */
function BusinessDetails() {
  return (
    <Section
      title="Business details"
      description="Shown to clients across the site. Edit in site settings file (src/config/site.ts)."
      card
    >
      <div className="divide-y divide-border rounded-lg border border-border px-3">
        <InfoRow label="Name">{site.name}</InfoRow>
        <InfoRow label="Phone">
          <a href={site.phoneHref} className="underline-offset-4 hover:underline">
            {site.phoneDisplay}
          </a>
        </InfoRow>
        <InfoRow label="WhatsApp">
          <a href={site.whatsappHref()} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
            {site.phoneDisplay}
          </a>
        </InfoRow>
        <InfoRow label="Email">
          <a href={site.emailHref} className="break-all underline-offset-4 hover:underline">
            {site.email}
          </a>
        </InfoRow>
        <InfoRow label="M-Pesa paybill">
          <span className="font-mono">{site.mpesa.paybill}</span>
        </InfoRow>
        <InfoRow label="Account number">{site.mpesa.accountFormat}</InfoRow>
      </div>
    </Section>
  );
}

/**
 * Lets an admin also work as a mechanic. Creates the mechanics row first and
 * then the role, so the mechanic view never opens without a mechanics row.
 * The AppShell then shows the Admin / Mechanic switch.
 */
function MechanicAccess() {
  const { user, hasRole, refetchRoles } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const enabled = hasRole("mechanic");

  const enable = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const { error: mechanicError } = await supabase
        .from("mechanics")
        .insert({ user_id: user.id, is_available: false, specializations: [] });
      if (mechanicError && mechanicError.code !== UNIQUE_VIOLATION) throw mechanicError;

      const { error: roleError } = await supabase.from("user_roles").insert({ user_id: user.id, role: "mechanic" });
      if (roleError && roleError.code !== UNIQUE_VIOLATION) throw roleError;

      await queryClient.invalidateQueries({ queryKey: myMechanicKey(user.id) });
      await refetchRoles();
      toast({ title: "Mechanic view enabled", description: "Use the Admin / Mechanic switch in the menu." });
    } catch (error) {
      toast({
        title: "Could not enable the mechanic view",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      title="Mechanic view"
      description="Take jobs yourself. Your jobs are kept separate from the admin pages."
      card
    >
      {enabled ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm">
            <Check className="h-4 w-4" aria-hidden />
            Enabled. Switch views from the menu.
          </p>
          <Button variant="outline" asChild>
            <Link to="/mechanic">Open mechanic view</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            You start as unavailable, so no jobs reach you until you turn availability on in the mechanic view.
          </p>
          <Button onClick={enable} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Wrench aria-hidden />}
            Enable mechanic view
          </Button>
        </div>
      )}
    </Section>
  );
}
