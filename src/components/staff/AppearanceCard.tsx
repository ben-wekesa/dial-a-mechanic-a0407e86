/** Theme choice block for admin and mechanic Settings. `<AppearanceCard />` */
import { ThemeSwitch } from "@/components/layout/ThemeSwitch";
import { Section } from "@/components/staff/Section";

export function AppearanceCard() {
  return (
    <Section title="Appearance" description="System follows your phone or computer setting." card>
      <ThemeSwitch />
    </Section>
  );
}
