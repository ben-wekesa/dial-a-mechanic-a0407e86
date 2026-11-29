/**
 * Titled block used on detail sheets and settings pages.
 *
 *   <Section title="Client" description="Who asked for help">...</Section>
 *   <InfoRow label="Phone">{phone}</InfoRow>
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Card look (border + background) instead of a plain block. */
  card?: boolean;
}

export function Section({ title, description, actions, children, className, card = false }: SectionProps) {
  return (
    <section className={cn(card && "rounded-xl border border-border bg-card p-4 sm:p-6", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function InfoRow({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-2 text-sm", className)}>
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-right font-medium">{children}</span>
    </div>
  );
}
