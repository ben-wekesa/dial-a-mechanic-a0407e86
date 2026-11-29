/**
 * Pure helpers for the mechanic screens (no React, no Supabase).
 *
 *   currentJob(jobs)          -> the job the mechanic is on now (or null)
 *   nextJobAction(job)        -> "start" | "complete" | null (what the DB allows)
 *   canEditPrice(job)         -> false once the job is paid
 *   todaysJobs(jobs, now)     -> active jobs plus jobs finished today
 *   historyTotals(jobs)
 */
import type { Database } from "@/integrations/supabase/types";
import { amountOf, startOfDay } from "../admin/requestLogic.ts";

type Row = Database["public"]["Tables"]["service_requests"]["Row"];
export type JobLike = Pick<
  Row,
  "id" | "status" | "payment_status" | "created_at" | "started_at" | "completed_at" | "final_cost" | "estimated_cost"
>;

const ACTIVE = new Set<Row["status"]>(["assigned", "approved", "in_progress"]);

export const isActiveJob = (job: Pick<Row, "status">) => ACTIVE.has(job.status);
export const isHistoryJob = (job: Pick<Row, "status">) => job.status === "completed" || job.status === "cancelled";

/**
 * Transitions a mechanic may make (database guard): assigned or approved ->
 * in_progress ("start"), in_progress -> completed ("complete").
 */
export function nextJobAction(job: Pick<Row, "status">): "start" | "complete" | null {
  if (job.status === "assigned" || job.status === "approved") return "start";
  if (job.status === "in_progress") return "complete";
  return null;
}

/** Mechanics may not change the price once the client's payment is confirmed. */
export const canEditPrice = (job: Pick<Row, "payment_status">) => job.payment_status !== "paid";

const time = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

/** In-progress job first (most recently started), else the oldest assigned job. */
export function currentJob<T extends JobLike>(jobs: readonly T[]): T | null {
  const inProgress = jobs
    .filter((j) => j.status === "in_progress")
    .sort((a, b) => time(b.started_at) - time(a.started_at));
  if (inProgress[0]) return inProgress[0];
  const waiting = jobs
    .filter((j) => j.status === "assigned" || j.status === "approved")
    .sort((a, b) => time(a.created_at) - time(b.created_at));
  return waiting[0] ?? null;
}

/** Active jobs plus anything completed or cancelled today, newest first. */
export function todaysJobs<T extends JobLike>(jobs: readonly T[], now: Date): T[] {
  const today = startOfDay(now).getTime();
  return jobs
    .filter((j) => isActiveJob(j) || (j.completed_at !== null && time(j.completed_at) >= today))
    .sort((a, b) => time(b.created_at) - time(a.created_at));
}

export interface HistoryTotals {
  completed: number;
  cancelled: number;
  /** Sum of amounts on completed jobs. */
  billed: number;
  /** Sum of amounts on completed jobs the admin marked paid. */
  paid: number;
}

export function historyTotals(jobs: readonly JobLike[]): HistoryTotals {
  const totals: HistoryTotals = { completed: 0, cancelled: 0, billed: 0, paid: 0 };
  for (const j of jobs) {
    if (j.status === "cancelled") totals.cancelled += 1;
    if (j.status !== "completed") continue;
    totals.completed += 1;
    const amount = amountOf(j) ?? 0;
    totals.billed += amount;
    if (j.payment_status === "paid") totals.paid += amount;
  }
  return totals;
}
