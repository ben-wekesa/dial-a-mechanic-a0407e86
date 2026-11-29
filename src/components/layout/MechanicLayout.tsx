/** Mechanic pages: `<MechanicLayout>{page}</MechanicLayout>` (AppShell with the mechanic menu). */
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export function MechanicLayout({ children }: { children: ReactNode }) {
  return <AppShell role="mechanic">{children}</AppShell>;
}
