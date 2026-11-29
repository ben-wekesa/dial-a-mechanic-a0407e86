/**
 * Mechanic writes, limited to what the database allows a mechanic:
 *
 *   const { start, complete, isPending } = useJobActions();
 *   await start(job);                       // assigned -> in_progress, starts location sharing
 *   await complete(job, 3000);              // in_progress -> completed with final price (KES)
 *   await complete(job, null);              // paid job: price left as is
 *
 *   const availability = useAvailability(); // mechanics.is_available
 *   availability.set(true)
 *
 *   const skills = useSaveSkills();          // mechanics.specializations
 *   skills.mutate(["Diagnostics"])
 *
 * Errors from the database are shown as a toast (useUpdateRequest / here).
 */
import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { myMechanicKey, useMyMechanic, useUpdateRequest, type ServiceRequest } from "@/hooks/useServiceRequests";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { canEditPrice } from "@/components/mechanic/jobLogic";

export function useJobActions() {
  const update = useUpdateRequest();
  const { mutateAsync } = update;
  const { startTracking, stopTracking, activeRequestId } = useMechanicLocation();

  const start = useCallback(
    async (job: ServiceRequest) => {
      try {
        await mutateAsync({ id: job.id, updates: { status: "in_progress", started_at: new Date().toISOString() } });
      } catch {
        return false;
      }
      await startTracking(job.id);
      return true;
    },
    [mutateAsync, startTracking],
  );

  const complete = useCallback(
    async (job: ServiceRequest, finalCost: number | null) => {
      const updates: TablesUpdate<"service_requests"> = { status: "completed", completed_at: new Date().toISOString() };
      if (finalCost !== null && canEditPrice(job)) updates.final_cost = finalCost;
      try {
        await mutateAsync({ id: job.id, updates });
      } catch {
        return false;
      }
      if (activeRequestId === job.id) await stopTracking();
      return true;
    },
    [mutateAsync, activeRequestId, stopTracking],
  );

  return { start, complete, isPending: update.isPending };
}

function useMechanicRowMutation<T>(build: (value: T) => TablesUpdate<"mechanics">, success: (value: T) => string) {
  const { user } = useAuth();
  const { mechanic } = useMyMechanic();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (value: T) => {
      if (!mechanic) throw new Error("Your mechanic profile is not set up yet. Ask an admin.");
      const { error } = await supabase.from("mechanics").update(build(value)).eq("id", mechanic.id);
      if (error) throw error;
      return value;
    },
    onSuccess: (value) => {
      queryClient.invalidateQueries({ queryKey: myMechanicKey(user?.id) });
      queryClient.invalidateQueries({ queryKey: ["mechanics"] });
      toast({ title: success(value) });
    },
    onError: (error: Error) => {
      toast({ title: "Not saved", description: error.message, variant: "destructive" });
    },
  });
}

export function useAvailability() {
  const { mechanic } = useMyMechanic();
  const mutation = useMechanicRowMutation<boolean>(
    (on) => ({ is_available: on }),
    (on) => (on ? "You are available for new jobs" : "You are unavailable for new jobs"),
  );
  return {
    available: !!mechanic?.is_available,
    set: (on: boolean) => mutation.mutate(on),
    isPending: mutation.isPending,
    hasMechanicRow: !!mechanic,
  };
}

export function useSaveSkills() {
  return useMechanicRowMutation<string[]>(
    (skills) => ({ specializations: skills }),
    () => "Skills saved",
  );
}
