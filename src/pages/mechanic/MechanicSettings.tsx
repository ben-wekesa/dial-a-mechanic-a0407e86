import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/staff/Section";
import { SkillPicker } from "@/components/staff/SkillPicker";
import { ProfileSettingsCard } from "@/components/staff/ProfileSettingsCard";
import { AppearanceCard } from "@/components/staff/AppearanceCard";
import { AvailabilityCard } from "@/components/mechanic/AvailabilityCard";
import { NoMechanicRow } from "@/components/mechanic/NoMechanicRow";
import { useSaveSkills } from "@/components/mechanic/useMechanicActions";
import { useMyMechanic } from "@/hooks/useServiceRequests";

export default function MechanicSettings() {
  const { mechanic, isLoading } = useMyMechanic();

  return (
    <MechanicLayout>
      <PageHeader title="Settings" description="Your profile, availability, skills and appearance." />
      <div className="max-w-3xl space-y-6">
        <ProfileSettingsCard description="Clients see your name, phone and photo on their job." />
        {!isLoading && !mechanic ? (
          <NoMechanicRow />
        ) : (
          <>
            <Section title="Availability" card>
              <AvailabilityCard className="border-0 bg-transparent p-0" />
            </Section>
            <SkillsSection saved={mechanic?.specializations ?? []} loading={isLoading} />
          </>
        )}
        <AppearanceCard />
      </div>
    </MechanicLayout>
  );
}

function SkillsSection({ saved, loading }: { saved: string[]; loading: boolean }) {
  const save = useSaveSkills();
  const [skills, setSkills] = useState<string[]>(saved);
  const savedKey = saved.join("|");

  useEffect(() => {
    setSkills(savedKey ? savedKey.split("|") : []);
  }, [savedKey]);

  const dirty = [...skills].sort().join("|") !== [...saved].sort().join("|");

  return (
    <Section title="Skills" description="Admins use these to pick the right mechanic for a job." card>
      <SkillPicker value={skills} onChange={setSkills} disabled={loading || save.isPending} />
      <Button className="mt-4" disabled={!dirty || save.isPending} onClick={() => save.mutate(skills)}>
        {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
        Save skills
      </Button>
    </Section>
  );
}
