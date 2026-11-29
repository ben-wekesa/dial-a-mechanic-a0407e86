/**
 * Live mechanic location.
 *
 * Mechanic side: ONE shared tracking state for the whole app, provided by
 * <MechanicLocationProvider> (mounted once in App). Every page that calls
 * useMechanicLocation() sees the same `isTracking`, and start/stop act on the
 * same geolocation watch. The watch is cleared on stop, when the provider
 * unmounts, and when the user signs out or changes.
 *
 * Client side: pass a requestId, or call subscribeToLocation(requestId), to
 * follow the assigned mechanic's position in realtime.
 *
 *   const { isTracking, startTracking, stopTracking } = useMechanicLocation();
 *   const { location } = useMechanicLocation(order.id);
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMyMechanic } from "@/hooks/useServiceRequests";
import { Tables } from "@/integrations/supabase/types";

type MechanicLocation = Tables<"mechanic_locations">;

interface TrackingContextValue {
  isTracking: boolean;
  activeRequestId: string | null;
  mechanicId: string | null;
  startTracking: (requestId: string) => Promise<void>;
  stopTracking: () => Promise<void>;
}

const TrackingContext = createContext<TrackingContextValue | undefined>(undefined);

export function MechanicLocationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { mechanic, isLoading: mechanicLoading } = useMyMechanic();
  const { toast } = useToast();
  const watchIdRef = useRef<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const mechanicId = mechanic?.id ?? null;

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
  }, []);

  const startTracking = useCallback(
    async (requestId: string) => {
      if (!navigator.geolocation) {
        toast({
          title: "Location unavailable",
          description: "This browser cannot share your location.",
          variant: "destructive",
        });
        return;
      }
      if (!mechanicId) {
        toast({
          title: "Mechanic profile not found",
          description: mechanicLoading
            ? "Your mechanic profile is still loading. Try again in a moment."
            : "Your account has no mechanic profile yet. Ask an admin to set it up.",
          variant: "destructive",
        });
        return;
      }

      // Only one watch at a time.
      clearWatch();

      watchIdRef.current = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude, heading, speed } = position.coords;
          const { error } = await supabase.from("mechanic_locations").upsert(
            {
              mechanic_id: mechanicId,
              request_id: requestId,
              latitude,
              longitude,
              heading: heading || null,
              speed: speed || null,
              is_tracking: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "mechanic_id" },
          );
          if (error) console.error("Error updating location:", error);
        },
        (error) => {
          toast({ title: "Location error", description: error.message, variant: "destructive" });
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
      );

      setActiveRequestId(requestId);
      setIsTracking(true);
      toast({ title: "Tracking started", description: "Your location is now shared with the client." });
    },
    [mechanicId, mechanicLoading, clearWatch, toast],
  );

  const stopTracking = useCallback(async () => {
    const wasTracking = watchIdRef.current !== null;
    clearWatch();
    setIsTracking(false);
    setActiveRequestId(null);

    if (mechanicId) {
      await supabase.from("mechanic_locations").update({ is_tracking: false }).eq("mechanic_id", mechanicId);
    }
    if (wasTracking) {
      toast({ title: "Tracking stopped", description: "Location sharing is off." });
    }
  }, [mechanicId, clearWatch, toast]);

  // Stop the watch when the user signs out or a different user signs in.
  const userId = user?.id ?? null;
  useEffect(() => {
    return () => {
      clearWatch();
      setIsTracking(false);
      setActiveRequestId(null);
    };
  }, [userId, clearWatch]);

  const value = useMemo(
    () => ({ isTracking, activeRequestId, mechanicId, startTracking, stopTracking }),
    [isTracking, activeRequestId, mechanicId, startTracking, stopTracking],
  );

  return <TrackingContext.Provider value={value}>{children}</TrackingContext.Provider>;
}

function subscribe(requestId: string, onLocation: (location: MechanicLocation) => void) {
  const channel = supabase
    .channel(`mechanic-location-${requestId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "mechanic_locations", filter: `request_id=eq.${requestId}` },
      (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          onLocation(payload.new as MechanicLocation);
        }
      },
    )
    .subscribe();

  supabase
    .from("mechanic_locations")
    .select("*")
    .eq("request_id", requestId)
    .maybeSingle()
    .then(({ data }) => {
      if (data) onLocation(data);
    });

  return () => {
    supabase.removeChannel(channel);
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMechanicLocation(requestId?: string) {
  const tracking = useContext(TrackingContext);
  if (!tracking) {
    throw new Error("useMechanicLocation must be used within a MechanicLocationProvider");
  }
  const [location, setLocation] = useState<MechanicLocation | null>(null);

  // Client view: follow the mechanic on a given request.
  useEffect(() => {
    if (!requestId) return;
    return subscribe(requestId, setLocation);
  }, [requestId]);

  /** Manual subscription; returns an unsubscribe function. */
  const subscribeToLocation = useCallback((reqId: string) => subscribe(reqId, setLocation), []);

  return {
    location,
    mechanicLocation: location, // Alias for backward compatibility
    isTracking: tracking.isTracking,
    activeRequestId: tracking.activeRequestId,
    startTracking: tracking.startTracking,
    stopTracking: tracking.stopTracking,
    mechanicId: tracking.mechanicId,
    subscribeToLocation,
  };
}
