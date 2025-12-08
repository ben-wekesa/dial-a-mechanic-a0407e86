import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";

type MechanicLocation = Tables<"mechanic_locations">;

export function useMechanicLocation(requestId?: string) {
  const { user, isMechanic } = useAuth();
  const { toast } = useToast();
  const [location, setLocation] = useState<MechanicLocation | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [mechanicId, setMechanicId] = useState<string | null>(null);

  // Get mechanic ID if user is a mechanic
  useEffect(() => {
    async function getMechanicId() {
      if (!user || !isMechanic) return;

      const { data } = await supabase
        .from("mechanics")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        setMechanicId(data.id);
      }
    }
    getMechanicId();
  }, [user, isMechanic]);

  // Subscribe to real-time location updates for clients (when requestId is provided)
  useEffect(() => {
    if (!requestId || isMechanic) return;

    const channel = supabase
      .channel(`mechanic-location-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "mechanic_locations",
          filter: `request_id=eq.${requestId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            setLocation(payload.new as MechanicLocation);
          }
        }
      )
      .subscribe();

    // Fetch initial location
    supabase
      .from("mechanic_locations")
      .select("*")
      .eq("request_id", requestId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setLocation(data);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId, isMechanic]);

  // Subscribe to location updates for a specific request (called manually by client)
  const subscribeToLocation = useCallback((reqId: string) => {
    const channel = supabase
      .channel(`mechanic-location-sub-${reqId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "mechanic_locations",
          filter: `request_id=eq.${reqId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            setLocation(payload.new as MechanicLocation);
          }
        }
      )
      .subscribe();

    // Fetch initial location
    supabase
      .from("mechanic_locations")
      .select("*")
      .eq("request_id", reqId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setLocation(data);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Start tracking location (for mechanics)
  const startTracking = useCallback(async (activeRequestId: string) => {
    if (!mechanicId || !navigator.geolocation) {
      toast({
        title: "Error",
        description: "Geolocation is not supported by your browser.",
        variant: "destructive",
      });
      return;
    }

    const id = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude, heading, speed } = position.coords;

        const { error } = await supabase.from("mechanic_locations").upsert(
          {
            mechanic_id: mechanicId,
            request_id: activeRequestId,
            latitude,
            longitude,
            heading: heading || null,
            speed: speed || null,
            is_tracking: true,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "mechanic_id",
          }
        );

        if (error) {
          console.error("Error updating location:", error);
        }
      },
      (error) => {
        toast({
          title: "Location Error",
          description: error.message,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );

    setWatchId(id);
    setIsTracking(true);

    toast({
      title: "Tracking Started",
      description: "Your location is now being shared with the client.",
    });
  }, [mechanicId, toast]);

  // Stop tracking location
  const stopTracking = useCallback(async () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }

    if (mechanicId) {
      await supabase
        .from("mechanic_locations")
        .update({ is_tracking: false })
        .eq("mechanic_id", mechanicId);
    }

    setIsTracking(false);

    toast({
      title: "Tracking Stopped",
      description: "Location sharing has been disabled.",
    });
  }, [watchId, mechanicId, toast]);

  return {
    location,
    mechanicLocation: location, // Alias for backward compatibility
    isTracking,
    startTracking,
    stopTracking,
    mechanicId,
    subscribeToLocation,
  };
}
