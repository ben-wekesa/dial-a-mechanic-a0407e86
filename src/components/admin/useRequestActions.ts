/**
 * The ONE place admin request actions live (dashboard, requests list and the
 * detail sheet all use it).
 *
 *   const actions = useRequestActions();
 *   await actions.approve(request.id);
 *   await actions.assign(request.id, mechanicId, 2500);   // estimate in KES, required
 *   await actions.cancel(request.id);
 *   await actions.setFinalCost(request.id, 3000);
 *   await actions.markPaid(request.id);
 *   await actions.saveNotes(request.id, "Called client");
 *   actions.isPending
 *
 * Each call resolves to true on success, false on failure. Errors are shown
 * as a toast by useUpdateRequest (the database message, as-is); notifications
 * and SMS are sent by the database.
 */
import { useCallback } from "react";
import { useUpdateRequest } from "@/hooks/useServiceRequests";
import type { TablesUpdate } from "@/integrations/supabase/types";

type Updates = TablesUpdate<"service_requests">;

export function useRequestActions() {
  const update = useUpdateRequest();
  const { mutateAsync } = update;

  const run = useCallback(
    async (id: string, updates: Updates) => {
      try {
        await mutateAsync({ id, updates });
        return true;
      } catch {
        // useUpdateRequest already showed the error toast.
        return false;
      }
    },
    [mutateAsync],
  );

  return {
    isPending: update.isPending,
    approve: (id: string) => run(id, { status: "approved" }),
    assign: (id: string, mechanicId: string, estimatedCost: number) =>
      run(id, { mechanic_id: mechanicId, status: "assigned", estimated_cost: estimatedCost }),
    cancel: (id: string) => run(id, { status: "cancelled" }),
    setFinalCost: (id: string, finalCost: number) => run(id, { final_cost: finalCost }),
    markPaid: (id: string) => run(id, { payment_status: "paid" }),
    saveNotes: (id: string, notes: string) => run(id, { admin_notes: notes.trim() ? notes.trim() : null }),
  };
}

export type RequestActions = ReturnType<typeof useRequestActions>;
