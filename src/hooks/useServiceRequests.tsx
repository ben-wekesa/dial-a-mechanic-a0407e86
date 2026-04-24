import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { notifyOrderCreated } from "@/services/notificationService";

type ServiceRequest = Tables<"service_requests">;
type ServiceRequestInsert = TablesInsert<"service_requests">;
type ServiceRequestUpdate = TablesUpdate<"service_requests">;

export function useServiceRequests() {
  const { user, isAdmin, isMechanic } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch service requests based on role
  const { data: requests, isLoading, error } = useQuery({
    queryKey: ["service-requests", user?.id, isAdmin, isMechanic],
    queryFn: async () => {
      let query = supabase.from("service_requests").select("*");

      if (isAdmin) {
        // Admin sees all requests
      } else if (isMechanic) {
        // Mechanic sees assigned requests
        const { data: mechanic } = await supabase
          .from("mechanics")
          .select("id")
          .eq("user_id", user!.id)
          .single();

        if (mechanic) {
          query = query.eq("mechanic_id", mechanic.id);
        }
      } else {
        // Client sees their own requests
        query = query.eq("client_id", user!.id);
      }

      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRequest[];
    },
    enabled: !!user,
  });

  // Create a new service request
  const createRequest = useMutation({
    mutationFn: async (request: Omit<ServiceRequestInsert, "client_id">) => {
      const { data, error } = await supabase
        .from("service_requests")
        .insert({
          ...request,
          client_id: user!.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      toast({
        title: "Request Submitted!",
        description: "Your service request has been created.",
      });
      notifyOrderCreated(data.client_id, data.id, data.service_type);
      // Sync new client to Zoho CRM (non-blocking, errors are non-fatal)
      supabase.functions
        .invoke("sync-to-zoho", {
          body: {
            clientName: data.client_name,
            clientEmail: data.client_email,
            clientPhone: data.client_phone,
            serviceType: data.service_type,
            requestId: data.id,
          },
        })
        .catch((err) => console.warn("Zoho sync skipped:", err));
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update a service request
  const updateRequest = useMutation({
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
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      toast({
        title: "Updated",
        description: "Service request has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    requests: requests ?? [],
    isLoading,
    error,
    createRequest,
    updateRequest,
  };
}
