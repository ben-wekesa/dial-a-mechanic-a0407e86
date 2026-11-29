/**
 * Small map of a job location for admins and mechanics, with a directions link.
 *
 *   <LocationMap lat={r.location_lat} lng={r.location_lng} label={r.location_address} />
 *   <LocationMap lat={...} lng={...} mechanic={[lat, lng]} />   // also show the mechanic
 *
 * Renders nothing but a note when there are no coordinates. Popup text is
 * set as plain text (never HTML), because the address is typed by the client.
 */
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPinOff, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const pin = (tone: "primary" | "foreground") =>
  L.divIcon({
    className: "",
    html: `<span class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background ${
      tone === "primary" ? "bg-primary" : "bg-foreground"
    }"><span class="h-2.5 w-2.5 rounded-full bg-background"></span></span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });

function textPopup(text: string) {
  const el = document.createElement("span");
  el.textContent = text;
  return el;
}

interface LocationMapProps {
  lat: number | null | undefined;
  lng: number | null | undefined;
  /** Plain text shown when the pin is tapped. */
  label?: string;
  /** Optional mechanic position, drawn as a second pin. */
  mechanic?: [number, number] | null;
  className?: string;
}

export function LocationMap({ lat, lng, label, mechanic, className }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const hasPoint = typeof lat === "number" && typeof lng === "number";

  // Create the map once per container.
  useEffect(() => {
    if (!hasPoint || !containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true }).setView([lat, lng], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    // Sheets and dialogs animate in; recompute the size once they settle.
    const timer = window.setTimeout(() => map.invalidateSize(), 350);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPoint]);

  // Pins and view.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || !hasPoint) return;
    layer.clearLayers();
    const client = L.marker([lat, lng], { icon: pin("primary") }).addTo(layer);
    if (label) client.bindPopup(textPopup(label));
    if (mechanic) {
      L.marker(mechanic, { icon: pin("foreground") }).bindPopup(textPopup("You")).addTo(layer);
      map.fitBounds(L.latLngBounds([[lat, lng], mechanic]), { padding: [32, 32], maxZoom: 16 });
    } else {
      map.setView([lat, lng], 15);
    }
  }, [hasPoint, lat, lng, label, mechanic]);

  if (!hasPoint) {
    return (
      <div className={cn("flex items-center gap-2 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground", className)}>
        <MapPinOff className="h-4 w-4 shrink-0" aria-hidden />
        No map pin for this request. Use the address above.
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div ref={containerRef} className="relative z-0 h-48 w-full overflow-hidden rounded-lg border border-border" />
      <Button variant="outline" size="sm" className="w-full" asChild>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Navigation aria-hidden />
          Directions in Google Maps
        </a>
      </Button>
    </div>
  );
}
