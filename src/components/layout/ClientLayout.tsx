/** Client pages: `<ClientLayout>{page}</ClientLayout>` (AppShell with the client menu). */
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export function ClientLayout({ children }: { children: ReactNode }) {
  return <AppShell role="client">{children}</AppShell>;
}
