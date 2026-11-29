/**
 * Service request data hooks. Each list hook is explicit about whose data it
 * reads; there is no "guess by role" hook any more.
 *
 *   useClientRequests()        the signed-in client's own requests
 *   useMechanicJobs()          jobs assigned to the signed-in user's mechanics
 *                              row; [] when they have no row (never unfiltered)
 *   useAllRequests()           every request (admin pages only; RLS enforces)
 *   useCreateRequest()         client creates a request
 *   useUpdateRequest()         admin/mechanic update (RLS limits mechanics)
 *   useSubmitPaymentReference() client submits an M-Pesa code via RPC
 *   useMyMechanic()            the signed-in user's mechanics row (or null)
 *   useAssignedMechanic(id)    client: assigned mechanic's name/phone/avatar
 *
 * All lists share the ["service-requests", ...] key prefix, so a single
 * invalidate (see useServiceRequestsRealtime) refreshes every list.
 *
 * Notifications: the database creates them now (triggers). The frontend must
 * NOT insert notifications here or anywhere else.
 */
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type ServiceRequest = Tables<"service_requests">;
type ServiceRequestInsert = TablesInsert<"service_requests">;
type ServiceRequestUpdate = TablesUpdate<"service_requests">;
export type Mechanic = Tables<"mechanics">;

export const serviceRequestKeys = {
  all: ["service-requests"] as const,
  client: (userId: string | undefined) => ["service-requests", "client", userId] as const,
  mechanic: (mechanicId: string | undefined) => ["service-requests", "mechanic", mechanicId] as const,
  admin: () => ["service-requests", "admin"] as const,
};

export const myMechanicKey = (userId: string | undefined) => ["my-mechanic", userId] as const;

/** The signed-in user's mechanics row, or null if they have none. */
export function useMyMechanic() {
  const { user, isMechanic } = useAuth();
  const query = useQuery({
    queryKey: myMechanicKey(user?.id),
    queryFn: async (): Promise<Mechanic | null> => {
      const { data, error } = await supabase
        .from("mechanics")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && isMechanic,
  });
  return {
    mechanic: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
  };
}

/** The signed-in client's own requests, newest first. */
export function useClientRequests() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: serviceRequestKeys.client(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_requests")
        .select("*")
        .eq("client_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRequest[];
    },
    enabled: !!user,
  });
  return {
    requests: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Jobs assigned to the signed-in user's own mechanics row. Always filtered by
 * mechanic_id, even for admins who are also mechanics. Returns [] (and
 * `hasMechanicRow: false`) when the user has no mechanics row.
 */
export function useMechanicJobs() {
  const { mechanic, isLoading: mechanicLoading, error: mechanicError } = useMyMechanic();
  const mechanicId = mechanic?.id;
  const query = useQuery({
    queryKey: serviceRequestKeys.mechanic(mechanicId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_requests")
        .select("*")
        .eq("mechanic_id", mechanicId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRequest[];
    },
    enabled: !!mechanicId,
  });
  return {
    requests: mechanicId ? (query.data ?? []) : [],
    isLoading: mechanicLoading || (!!mechanicId && query.isLoading),
    error: mechanicError ?? query.error,
    refetch: query.refetch,
    mechanic,
    hasMechanicRow: !mechanicLoading && !!mechanic,
  };
}

/** Every request (admin pages). RLS returns nothing to non-admins. */
export function useAllRequests() {
  const { user, isAdmin } = useAuth();
  const query = useQuery({
    queryKey: serviceRequestKeys.admin(),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRequest[];
    },
    enabled: !!user && isAdmin,
  });
  return {
    requests: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Client creates a request. The DB forces status/payment/mechanic/costs and
 * enforces the booking limit; its error message is shown as-is.
 */
export function useCreateRequest() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: Omit<ServiceRequestInsert, "client_id">) => {
      const { data, error } = await supabase
        .from("service_requests")
        .insert({ ...request, client_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: serviceRequestKeys.all });
      // No notification inserts: the database notifies the client and admins.
      // Zoho CRM sync: requestId only (the function reads the rest server-side
      // with verify_jwt on). Non-blocking; failures are ignored. Zoho is off for now.
      supabase.functions
        .invoke("sync-to-zoho", { body: { requestId: data.id } })
        .catch((err) => console.warn("Zoho sync skipped:", err));
    },
    onError: (error: Error) => {
      toast({ title: "Could not submit request", description: error.message, variant: "destructive" });
    },
  });
}

/** Update a request. Admins may change anything; RLS limits mechanics. */
export function useUpdateRequest() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: ServiceRequestUpdate }) => {
      const { data, error } = await supabase
        .from("service_requests")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // The database sends any notifications for status changes.
      queryClient.invalidateQueries({ queryKey: serviceRequestKeys.all });
      toast({ title: "Updated", description: "Service request has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

// TODO: regenerate src/integrations/supabase/types.ts once stream A adds
// submit_payment_reference and get_assigned_mechanic, then drop this loose typing.
type LooseRpc = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: PostgrestError | null }>;

/**
 * Client submits an M-Pesa reference for their request. Uses the
 * submit_payment_reference RPC (sets payment_status 'pending' + reference);
 * never a direct table update.
 *
 *   const submit = useSubmitPaymentReference();
 *   submit.mutate({ requestId, reference: "QGH3X7Y2KL" });
 */
export function useSubmitPaymentReference() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, reference }: { requestId: string; reference: string }) => {
      const rpc = supabase.rpc.bind(supabase) as unknown as LooseRpc;
      const { data, error } = await rpc("submit_payment_reference", {
        p_request_id: requestId,
        p_reference: reference.trim(),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceRequestKeys.all });
      toast({ title: "Payment submitted", description: "We will confirm your payment shortly." });
    },
    onError: (error: Error) => {
      toast({ title: "Could not submit payment", description: error.message, variant: "destructive" });
    },
  });
}

export interface AssignedMechanic {
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
}

/**
 * Client view of the mechanic assigned to one of their requests, via the
 * get_assigned_mechanic RPC (clients cannot read mechanic profiles directly).
 * Returns null when no mechanic is assigned.
 *
 *   const { mechanic, isLoading, error } = useAssignedMechanic(order.id);
 */
export function useAssignedMechanic(requestId: string | null | undefined) {
  const query = useQuery({
    queryKey: ["service-requests", "assigned-mechanic", requestId],
    queryFn: async (): Promise<AssignedMechanic | null> => {
      const rpc = supabase.rpc.bind(supabase) as unknown as LooseRpc;
      const { data, error } = await rpc("get_assigned_mechanic", { p_request_id: requestId });
      if (error) throw error;
      const rows = (Array.isArray(data) ? data : data ? [data] : []) as AssignedMechanic[];
      return rows[0] ?? null;
    },
    enabled: !!requestId,
  });
  return { mechanic: query.data ?? null, isLoading: query.isLoading, error: query.error };
}

/**
 * One realtime subscription for service_requests that invalidates every
 * request list (RLS decides which rows each user receives). Mounted once for
 * signed-in users by <ServiceRequestsRealtime /> (src/components/shared) in App.
 */
export function useServiceRequestsRealtime() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`service-requests-live-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "service_requests" }, () => {
        queryClient.invalidateQueries({ queryKey: serviceRequestKeys.all });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
