/** Skills a mechanic can list (admin create form and mechanic Settings). */
export const SPECIALIZATION_OPTIONS = [
  "Engine Repair",
  "Electrical Systems",
  "Brake Service",
  "Transmission",
  "Diagnostics",
  "Oil Change",
  "Tire Service",
  "Battery Service",
  "AC Repair",
  "Jump Start",
] as const;

export function toggleItem(list: readonly string[], item: string): string[] {
  return list.includes(item) ? list.filter((s) => s !== item) : [...list, item];
}
