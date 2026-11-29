/**
 * Pure helpers for the admin and mechanic request screens (no React, no
 * Supabase), so they can be unit tested with `node --test`.
 *
 *   formatKES(1500)                      -> "KES 1,500"
 *   computeAdminKpis(requests, new Date())
 *   needsAction(request)                 -> admin must do something
 *   filterRequests(requests, { status: "pending", payment: "all", query: "" })
 *   parsePrice("1,500")                  -> { ok: true, value: 1500 }
 *   requestSummary(request)              -> "Jane · Toyota Axio · Westlands"
 */
import type { Database } from "@/integrations/supabase/types";
import { format, isToday } from "date-fns";
import { amountDue } from "../../lib/status.ts";

type Row = Database["public"]["Tables"]["service_requests"]["Row"];
type RequestStatus = Database["public"]["Enums"]["request_status"];
type PaymentStatus = Database["public"]["Enums"]["payment_status"];
type ServiceType = Database["public"]["Enums"]["service_type"];

/** The subset of a request row these helpers read. */
export type RequestLike = Pick<
  Row,
  | "id"
  | "status"
  | "payment_status"
  | "created_at"
  | "completed_at"
  | "estimated_cost"
  | "final_cost"
  | "client_name"
  | "car_make"
  | "car_model"
  | "car_year"
  | "license_plate"
  | "location_address"
  | "client_phone"
>;

export const serviceTypeLabels: Record<ServiceType, string> = {
  emergency_rescue: "Emergency rescue",
  repair_at_home: "Repair at home",
  normal_service: "Normal service",
};

export function serviceTypeLabel(type: string | null | undefined): string {
  if (type && Object.prototype.hasOwnProperty.call(serviceTypeLabels, type)) {
    return serviceTypeLabels[type as ServiceType];
  }
  return type ? type.replace(/_/g, " ") : "Service";
}

/** "KES 1,500" (no decimals unless the amount has cents). */
export function formatKES(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "KES -";
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return `KES ${amount.toLocaleString("en-KE", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** Amount the client pays: final cost if set, else the estimate (src/lib/status.ts). */
export const amountOf = amountDue;

/** "2019 Toyota Axio", or "Vehicle not given". */
export function carLabel(request: Pick<Row, "car_make" | "car_model" | "car_year">): string {
  const parts = [request.car_year ? String(request.car_year) : "", request.car_make ?? "", request.car_model ?? ""]
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length ? parts.join(" ") : "Vehicle not given";
}

/** First part of the address ("Westlands, Nairobi" -> "Westlands"). */
export function areaOf(address: string | null | undefined): string {
  const first = (address ?? "").split(",")[0]?.trim();
  return first || "No location";
}

/** "name · car · area" for list rows. */
export function requestSummary(request: Pick<Row, "client_name" | "car_make" | "car_model" | "car_year" | "location_address">): string {
  const car = carLabel(request);
  return [request.client_name?.trim() || "Client", car === "Vehicle not given" ? "" : car, areaOf(request.location_address)]
    .filter(Boolean)
    .join(" · ");
}

/** Local midnight of `now`. */
export function startOfDay(now: Date): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Local Monday 00:00 of the week containing `now`. */
export function startOfWeekMonday(now: Date): Date {
  const d = startOfDay(now);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return d;
}

const WAITING: RequestStatus[] = ["pending", "approved"];
const ON_THE_ROAD: RequestStatus[] = ["assigned", "in_progress"];

export interface AdminKpis {
  /** Pending or approved: no mechanic on the way yet. */
  waiting: number;
  /** Assigned or in progress. */
  onTheRoad: number;
  /** Completed with completed_at today (local time). */
  completedToday: number;
  /**
   * Sum of amounts of paid jobs completed since Monday 00:00. There is no
   * paid_at column, so the completion date stands in for the week.
   */
  paidThisWeek: number;
  /** Client submitted an M-Pesa code that is not confirmed yet. */
  paymentsToConfirm: number;
}

export function computeAdminKpis(requests: readonly RequestLike[], now: Date): AdminKpis {
  const today = startOfDay(now).getTime();
  const week = startOfWeekMonday(now).getTime();
  const kpis: AdminKpis = { waiting: 0, onTheRoad: 0, completedToday: 0, paidThisWeek: 0, paymentsToConfirm: 0 };
  for (const r of requests) {
    if (WAITING.includes(r.status)) kpis.waiting += 1;
    if (ON_THE_ROAD.includes(r.status)) kpis.onTheRoad += 1;
    const completedAt = r.completed_at ? new Date(r.completed_at).getTime() : null;
    if (r.status === "completed" && completedAt !== null && completedAt >= today) kpis.completedToday += 1;
    if (r.payment_status === "paid" && completedAt !== null && completedAt >= week) {
      kpis.paidThisWeek += amountOf(r) ?? 0;
    }
    if (r.payment_status === "pending" && r.status !== "cancelled") kpis.paymentsToConfirm += 1;
  }
  return kpis;
}

/** Why a request needs an admin, or null. */
export function actionNeeded(request: Pick<Row, "status" | "payment_status">): string | null {
  if (request.status === "pending") return "Approve";
  if (request.status === "approved") return "Assign a mechanic";
  if (request.payment_status === "pending" && request.status !== "cancelled") return "Confirm payment";
  return null;
}

export const needsAction = (request: Pick<Row, "status" | "payment_status">) => actionNeeded(request) !== null;

export type StatusFilter = "all" | "active" | RequestStatus;
export type PaymentFilter = "all" | PaymentStatus;

export interface RequestFilters {
  status: StatusFilter;
  payment: PaymentFilter;
  query: string;
}

export function matchesFilters(request: RequestLike, filters: RequestFilters): boolean {
  if (filters.status === "active") {
    if (![...WAITING, ...ON_THE_ROAD].includes(request.status)) return false;
  } else if (filters.status !== "all" && request.status !== filters.status) {
    return false;
  }
  if (filters.payment !== "all" && request.payment_status !== filters.payment) return false;
  const q = filters.query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    request.client_name,
    request.client_phone,
    request.car_make,
    request.car_model,
    request.license_plate,
    request.location_address,
    request.id.slice(0, 8),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export function filterRequests<T extends RequestLike>(requests: readonly T[], filters: RequestFilters): T[] {
  return requests.filter((r) => matchesFilters(r, filters));
}

export type PriceResult = { ok: true; value: number; error?: undefined } | { ok: false; value?: undefined; error: string };

/** Parse a KES amount typed by a person. Commas and spaces are allowed; must be >= 0. */
export function parsePrice(input: string): PriceResult {
  const cleaned = input.replace(/[\s,]/g, "").replace(/^KES/i, "");
  if (!cleaned) return { ok: false, error: "Enter an amount in KES." };
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return { ok: false, error: "Use numbers only, for example 2500." };
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return { ok: false, error: "The amount must be zero or more." };
  if (value > 10_000_000) return { ok: false, error: "That amount looks too high." };
  return { ok: true, value };
}

/** Prefill for a price field: final cost, else the estimate, else empty. */
export function pricePrefill(request: Pick<Row, "final_cost" | "estimated_cost">): string {
  const v = amountOf(request);
  return v === null ? "" : String(v);
}

/** Readable message for a "Maximum of 2 admin" style DB error, passed through otherwise. */
export function friendlyDbError(message: string | null | undefined): string {
  const text = (message ?? "").trim();
  if (!text) return "Something went wrong. Please try again.";
  if (/duplicate key|already exists/i.test(text)) return "That change was already made.";
  if (/row-level security|permission denied/i.test(text)) return "You do not have permission to do that.";
  return text;
}

/** List time: "14:05" today, else "3 Dec, 14:05". */
export function requestTime(iso: string): string {
  const d = new Date(iso);
  return isToday(d) ? format(d, "HH:mm") : format(d, "d MMM, HH:mm");
}

/** Exact time for timelines: "Mon 30 Nov 2026, 14:05:09". */
export function exactTime(iso: string | null | undefined): string | null {
  return iso ? format(new Date(iso), "EEE d MMM yyyy, HH:mm:ss") : null;
}
