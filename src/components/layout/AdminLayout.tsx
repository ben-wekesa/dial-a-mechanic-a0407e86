/** Admin pages: `<AdminLayout>{page}</AdminLayout>` (AppShell with the admin menu). */
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";

export function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell role="admin">{children}</AppShell>;
}
