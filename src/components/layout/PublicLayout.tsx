/**
 * Visitor pages: `<PublicLayout>{page}</PublicLayout>` = Navbar + main + Footer.
 * The Navbar is fixed, so main gets top padding. Pass `bare` to skip the
 * padding (e.g. a full-bleed hero that sits under the Navbar).
 */
import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { cn } from "@/lib/utils";

export function PublicLayout({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className={cn("flex-1", !bare && "pt-16 lg:pt-20")}>{children}</main>
      <Footer />
    </div>
  );
}
