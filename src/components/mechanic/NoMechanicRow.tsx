/** Shown on mechanic pages when the user has no mechanics row yet. */
import { UserX } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";

export function NoMechanicRow() {
  return (
    <EmptyState
      icon={UserX}
      title="Your mechanic profile is not set up"
      description="Ask an admin to finish setting up your mechanic account. Jobs will show up here after that."
    />
  );
}
