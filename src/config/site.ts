/**
 * Brand and contact constants. This is the ONLY place these values live.
 *
 * Usage:
 *   import { site } from "@/config/site";
 *   <a href={site.phoneHref}>{site.phoneDisplay}</a>
 *   <a href={site.whatsappHref("Hi, I need a mechanic")}>WhatsApp</a>
 *   site.mpesa.paybill, site.mpesa.accountFor(request.id)
 *
 * index.html also reads these at build time (see the `siteHtml` plugin in
 * vite.config.ts, which replaces %SITE_*% placeholders).
 *
 * Email and paybill confirmed by the owner 2026-11-29.
 */

const PHONE_E164 = "+254729219485";

export const site = {
  name: "Dial-a-Mechanic",
  tagline: "24/7 mobile mechanics",
  /** Public site origin, no trailing slash. Used for canonical/OG URLs. */
  url: "https://www.call-a-mechanic.co.ke",

  /** E.164 phone number, e.g. for tel: links and structured data. */
  phone: PHONE_E164,
  /** Human-readable phone number. */
  phoneDisplay: "+254 729 219485",
  phoneHref: `tel:${PHONE_E164}`,

  /** WhatsApp uses the same number. */
  whatsapp: PHONE_E164,
  whatsappHref: (text?: string) =>
    `https://wa.me/${PHONE_E164.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`,

  /** Confirmed by the owner 2026-11-29. */
  email: "support@dialamechanic.co.ke",
  emailHref: "mailto:support@dialamechanic.co.ke",

  mpesa: {
    /** Confirmed by the owner 2026-11-29. */
    paybill: "400200",
    /** How the client fills the M-Pesa "Account No" field. */
    accountFormat: "First 8 characters of the order number, in capitals",
    accountFor: (requestId: string) => requestId.slice(0, 8).toUpperCase(),
  },
} as const;

export type Site = typeof site;
