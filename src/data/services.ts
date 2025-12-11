import {
  Siren,
  Home,
  Wrench,
  Car,
  Battery,
  Cog,
  Paintbrush,
  Thermometer,
  CircleDot,
  KeySquare,
} from "lucide-react";

export const services = [
  {
    id: "emergency",
    icon: Siren,
    title: "Emergency Rescue",
    description:
      "Stranded on the road? Our rapid response team is available 24/7 for breakdowns, accidents, and urgent repairs. Help arrives within 30 minutes.",
    estimatedTime: "30 min response",
    serviceType: "emergency",
  },
  {
    id: "home-repair",
    icon: Home,
    title: "Repair at Home",
    description:
      "Skip the garage visit. Our certified mechanics come to your location for convenient repairs, maintenance, and diagnostics at your doorstep.",
    estimatedTime: "Same day service",
    serviceType: "home-repair",
  },
  {
    id: "regular-service",
    icon: Wrench,
    title: "Regular Service",
    description:
      "Complete vehicle maintenance including oil changes, brake inspections, fluid checks, and multi-point inspections to keep your car running smoothly.",
    estimatedTime: "2-4 hours",
    serviceType: "regular-service",
  },
  {
    id: "engine-repair",
    icon: Cog,
    title: "Engine Repair",
    description:
      "From minor tune-ups to major overhauls, our expert technicians handle all engine-related issues with precision and care.",
    estimatedTime: "4-8 hours",
    serviceType: "engine-repair",
  },
  {
    id: "battery-service",
    icon: Battery,
    title: "Battery Service",
    description:
      "Battery testing, replacement, and jump-start services. We carry batteries for all vehicle makes and models.",
    estimatedTime: "30-60 min",
    serviceType: "battery-service",
  },
  {
    id: "tire-service",
    icon: CircleDot,
    title: "Tire Service",
    description:
      "Flat tire repair, rotation, balancing, and replacement. Mobile tire service available for roadside emergencies.",
    estimatedTime: "30-90 min",
    serviceType: "tire-service",
  },
  {
    id: "ac-repair",
    icon: Thermometer,
    title: "AC Repair",
    description:
      "Air conditioning diagnostics, recharge, and repair. Stay cool with our comprehensive climate control services.",
    estimatedTime: "1-3 hours",
    serviceType: "ac-repair",
  },
  {
    id: "body-paint",
    icon: Paintbrush,
    title: "Body & Paint",
    description:
      "Dent repair, scratch removal, and professional painting services. Restore your vehicle's appearance to showroom quality.",
    estimatedTime: "1-5 days",
    serviceType: "body-paint",
  },
  {
    id: "key-replacement",
    icon: KeySquare,
    title: "Key Replacement & Duplicates",
    description:
      "Lost, broken, or worn out keys? Our mobile locksmith specialists cut, program, and repair smart keys, remotes, and immobilizers on-site so you can get back on the road without waiting on the dealership.",
    estimatedTime: "45-90 min",
    serviceType: "key-replacement",
  },
];

export const serviceTypes = [
  { value: "emergency", label: "Emergency Rescue" },
  { value: "home-repair", label: "Repair at Home" },
  { value: "regular-service", label: "Normal Service at Home" },
  { value: "engine-repair", label: "Engine Repair" },
  { value: "battery-service", label: "Battery Service" },
  { value: "tire-service", label: "Tire Service" },
  { value: "ac-repair", label: "AC Repair" },
  { value: "body-paint", label: "Body & Paint" },
];
