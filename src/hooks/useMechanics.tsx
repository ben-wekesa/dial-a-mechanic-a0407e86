import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { notifyMechanicAssigned } from "@/services/notificationService";

type Mechanic = Tables<"mechanics">;

interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
}

interface MechanicWithProfile extends Mechanic {
  profile?: Profile | null;
}

export function useMechanics() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all mechanics with their profiles
  const { data: mechanics, isLoading, error } = useQuery({
    queryKey: ["mechanics"],
    queryFn: async () => {
      // First get mechanics
      const { data: mechanicsData, error: mechanicsError } = await supabase
        .from("mechanics")
        .select("*")
        .order("rating", { ascending: false });

      if (mechanicsError) throw mechanicsError;

      // Then get profiles for these mechanics
      const userIds = mechanicsData.map(m => m.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("*")
        .in("id", userIds);

      // Combine the data
      const mechanicsWithProfiles: MechanicWithProfile[] = mechanicsData.map(m => ({
        ...m,
        profile: profilesData?.find(p => p.id === m.user_id) || null,
      }));

      return mechanicsWithProfiles;
    },
  });

  // Get available mechanics
  const availableMechanics = mechanics?.filter((m) => m.is_available) || [];

  // Assign mechanic to a request
  const assignMechanic = useMutation({
    mutationFn: async ({ requestId, mechanicId }: { requestId: string; mechanicId: string }) => {
      const { data, error } = await supabase
        .from("service_requests")
        .update({
          mechanic_id: mechanicId,
          status: "assigned",
        })
        .eq("id", requestId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      queryClient.invalidateQueries({ queryKey: ["mechanics"] });
      toast({
        title: "Mechanic Assigned",
        description: "The mechanic has been assigned to this request.",
      });
      const mechanic = mechanics?.find((m) => m.id === variables.mechanicId);
      const mechanicName = mechanic?.profile?.full_name || "Your mechanic";
      notifyMechanicAssigned(data.client_id, variables.mechanicId, data.id, mechanicName);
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
    mechanics,
    availableMechanics,
    isLoading,
    error,
    assignMechanic,
  };
}
