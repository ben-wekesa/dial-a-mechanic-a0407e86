/**
 * Request form values, validation and the visitor draft.
 *
 * A visitor may fill /request before logging in. On submit the form is saved
 * to sessionStorage (saveRequestDraft), the visitor logs in or signs up, and
 * RequestService restores it (loadRequestDraft) ready to submit. The draft is
 * cleared once the request is created.
 */
import { DEFAULT_SERVICE_TYPE, isServiceType, type ServiceType } from "./serviceTypes.ts";

export interface RequestFormValues {
  serviceType: ServiceType;
  carMake: string;
  carModel: string;
  carYear: string;
  licensePlate: string;
  location: string;
  lat: number | null;
  lng: number | null;
  name: string;
  phone: string;
  email: string;
  description: string;
}

export type RequestFormErrors = Partial<Record<keyof RequestFormValues, string>>;

export const emptyRequestForm = (serviceType: ServiceType = DEFAULT_SERVICE_TYPE): RequestFormValues => ({
  serviceType,
  carMake: "",
  carModel: "",
  carYear: "",
  licensePlate: "",
  location: "",
  lat: null,
  lng: null,
  name: "",
  phone: "",
  email: "",
  description: "",
});

export const REQUEST_DRAFT_KEY = "dial-a-mechanic:request-draft";
const DRAFT_VERSION = 1;

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): DraftStorage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

export function saveRequestDraft(values: RequestFormValues, storage: DraftStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(REQUEST_DRAFT_KEY, JSON.stringify({ version: DRAFT_VERSION, values }));
  } catch {
    // Storage full or blocked: the visitor will have to fill the form again.
  }
}

const STRING_FIELDS = [
  "carMake",
  "carModel",
  "carYear",
  "licensePlate",
  "location",
  "name",
  "phone",
  "email",
  "description",
] as const;

const asCoord = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** The saved draft, or null if there is none or it is unreadable. */
export function loadRequestDraft(storage: DraftStorage | null = defaultStorage()): RequestFormValues | null {
  if (!storage) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(REQUEST_DRAFT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== DRAFT_VERSION || typeof parsed.values !== "object" || !parsed.values) return null;
    const v = parsed.values as Record<string, unknown>;
    const values = emptyRequestForm(isServiceType(v.serviceType) ? v.serviceType : DEFAULT_SERVICE_TYPE);
    for (const field of STRING_FIELDS) {
      if (typeof v[field] === "string") values[field] = v[field] as string;
    }
    values.lat = asCoord(v.lat);
    values.lng = asCoord(v.lng);
    if (values.lat === null || values.lng === null) {
      values.lat = null;
      values.lng = null;
    }
    return values;
  } catch {
    return null;
  }
}

export function clearRequestDraft(storage: DraftStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(REQUEST_DRAFT_KEY);
  } catch {
    // ignore
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Any phone number is allowed (the SMS goes to what the client types), but it
 * must look like one: optional +, then 9 to 15 digits (spaces, dashes and
 * brackets are ignored).
 */
export function isPlausiblePhone(value: string): boolean {
  const compact = value.trim().replace(/[\s\-()]/g, "");
  return /^\+?\d{9,15}$/.test(compact);
}

export function validateRequestForm(values: RequestFormValues, now: Date = new Date()): RequestFormErrors {
  const errors: RequestFormErrors = {};
  if (!isServiceType(values.serviceType)) errors.serviceType = "Choose a service.";
  if (!values.location.trim()) errors.location = "Tell us where the car is, or use your current location.";
  if (!values.name.trim()) errors.name = "Enter your name.";
  if (!values.phone.trim()) errors.phone = "Enter a phone number we can call.";
  else if (!isPlausiblePhone(values.phone)) errors.phone = "Enter a valid phone number, for example 0712 345 678.";
  if (!values.email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.carYear.trim()) {
    const year = Number(values.carYear);
    const maxYear = now.getFullYear() + 1;
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
      errors.carYear = `Enter a year between 1950 and ${maxYear}.`;
    }
  }
  return errors;
}

/** The client's own fields for the insert (the DB sets status, payment and costs). */
export function toRequestInsert(values: RequestFormValues) {
  const text = (value: string) => value.trim() || null;
  return {
    service_type: values.serviceType,
    client_name: values.name.trim(),
    client_email: values.email.trim(),
    client_phone: values.phone.trim(),
    car_make: text(values.carMake),
    car_model: text(values.carModel),
    car_year: values.carYear.trim() ? Number.parseInt(values.carYear, 10) : null,
    license_plate: values.licensePlate.trim() ? values.licensePlate.trim().toUpperCase() : null,
    location_address: values.location.trim(),
    location_lat: values.lat,
    location_lng: values.lng,
    problem_description: text(values.description),
  };
}
