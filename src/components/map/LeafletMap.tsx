import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in Leaflet with Vite
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: Array<{
    position: [number, number];
    popup?: string;
    icon?: "mechanic" | "client" | "default";
  }>;
  className?: string;
  onMapClick?: (lat: number, lng: number) => void;
  showRoute?: boolean;
  mechanicPosition?: [number, number];
  clientPosition?: [number, number];
}

const mechanicIcon = L.divIcon({
  className: "custom-marker",
  html: `<div class="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-lg border-2 border-background">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary-foreground">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

const clientIcon = L.divIcon({
  className: "custom-marker",
  html: `<div class="w-10 h-10 rounded-full bg-destructive flex items-center justify-center shadow-lg border-2 border-background">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-destructive-foreground">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

const NAIROBI_CENTER: [number, number] = [-1.2921, 36.8219];

export function LeafletMap({
  center = NAIROBI_CENTER,
  zoom = 13,
  markers = [],
  className = "h-64",
  onMapClick,
  mechanicPosition,
  clientPosition,
}: LeafletMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersLayer = useRef<L.LayerGroup | null>(null);
  const routeLayer = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current).setView(center, zoom);

    // Use OpenStreetMap tiles (free)
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current);

    markersLayer.current = L.layerGroup().addTo(map.current);

    if (onMapClick) {
      map.current.on("click", (e) => {
        onMapClick(e.latlng.lat, e.latlng.lng);
      });
    }

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Update center when it changes
  useEffect(() => {
    if (map.current) {
      map.current.setView(center, zoom);
    }
  }, [center, zoom]);

  // Update markers
  useEffect(() => {
    if (!markersLayer.current) return;

    markersLayer.current.clearLayers();

    markers.forEach((marker) => {
      let icon: L.DivIcon | L.Icon.Default = new L.Icon.Default();
      if (marker.icon === "mechanic") icon = mechanicIcon;
      if (marker.icon === "client") icon = clientIcon;

      const m = L.marker(marker.position, { icon }).addTo(markersLayer.current!);
      if (marker.popup) {
        m.bindPopup(marker.popup);
      }
    });

    // Add mechanic and client markers if provided
    if (mechanicPosition) {
      L.marker(mechanicPosition, { icon: mechanicIcon })
        .bindPopup("Mechanic Location")
        .addTo(markersLayer.current);
    }

    if (clientPosition) {
      L.marker(clientPosition, { icon: clientIcon })
        .bindPopup("Your Location")
        .addTo(markersLayer.current);
    }
  }, [markers, mechanicPosition, clientPosition]);

  // Draw route between mechanic and client
  useEffect(() => {
    if (!map.current) return;

    if (routeLayer.current) {
      map.current.removeLayer(routeLayer.current);
    }

    if (mechanicPosition && clientPosition) {
      routeLayer.current = L.polyline([mechanicPosition, clientPosition], {
        color: "hsl(35 100% 50%)",
        weight: 4,
        opacity: 0.7,
        dashArray: "10, 10",
      }).addTo(map.current);

      // Fit bounds to show both markers
      const bounds = L.latLngBounds([mechanicPosition, clientPosition]);
      map.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [mechanicPosition, clientPosition]);

  return (
    <div ref={mapContainer} className={`rounded-xl overflow-hidden ${className}`} />
  );
}
