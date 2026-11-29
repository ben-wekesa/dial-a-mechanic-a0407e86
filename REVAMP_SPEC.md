# Dial-a-Mechanic revamp spec (approved by Ben 2026-11-29)

Every builder follows this file exactly. If something is unclear or you want to deviate, STOP and report the question instead of choosing.

## Decisions
- Brand name everywhere: **Dial-a-Mechanic** (replace "Call A Mechanic" in UI, index.html, sw.js, SEO, toasts).
- Font: keep **Manrope** (already installed via @fontsource).
- Theme: dark + light. Default follows the phone/OS (`prefers-color-scheme`); a System / Dark / Light switch in each role's Settings. Use `next-themes` (already a dependency) with `attribute="class"`; Tailwind `darkMode: ["class"]`. Dark is the base design.
- Colours (approved mockup https://claude.ai/artifact/VigrX8AUwAghhqu5z47VJR): OLED black + neutral greys with NO blue tint; orange `#ff9500` is the ONLY accent, used for the primary button, the selected nav item, focus ring and small highlights. No gradients, glows, blur-glass, or coloured shadows anywhere. Status colours carry meaning only.
- Pricing: admin enters `estimated_cost` when assigning a mechanic; mechanic confirms/changes `final_cost` when completing. Client pays `final_cost ?? estimated_cost` via M-Pesa (manual reference flow).
- Contact details live in ONE file `src/config/site.ts` (name, phone `+254729219485`, WhatsApp same number, email `support@dialamechanic.co.ke` (confirmed), M-Pesa paybill `400200` (confirmed), account format). Nothing else hard-codes them. No fake address; remove dead `#` social/privacy/terms links (hide them).

## Theme tokens (shadcn HSL format in src/index.css)
Dark (`.dark` and the base):
background 0 0% 0% · foreground 0 0% 100% · card 0 0% 6% · popover 0 0% 6% · secondary 0 0% 10% · muted 0 0% 8% · muted-foreground 0 0% 64% · accent (hover surface) 0 0% 10% · accent-foreground 0 0% 100% · border 0 0% 15% · input 0 0% 15% · primary 35 100% 50% · primary-foreground 0 0% 0% · ring 35 100% 50% · destructive 0 72% 51% · success 145 79% 38% · warning 41 92% 47% · info 0 0% 64%
Light:
background 0 0% 100% · foreground 0 0% 4% · card 0 0% 100% · popover 0 0% 100% · secondary 0 0% 96% · muted 0 0% 96% · muted-foreground 0 0% 36% · accent 0 0% 94% · accent-foreground 0 0% 4% · border 0 0% 90% · input 0 0% 90% · primary 35 100% 50% · primary-foreground 0 0% 0% · ring 35 100% 50%
Selected nav item: bg `primary/14%`, text orange (dark `#ffad33`, light `#a85a00`). Remove `--gradient-*` and `--shadow-glow`; keep at most one subtle neutral shadow for popovers.
Status badge (ONE shared component `StatusBadge`): dot + label, neutral pill. pending=warning, approved=info, assigned=info, in_progress=primary, completed=success, cancelled=destructive; payment: unpaid=muted, pending=warning, paid=success.

## Roles, menus, landing
| Role | Menu | Home after login / when blocked |
|---|---|---|
| Visitor | Services, Request a mechanic, Log in | `/` |
| Client | My orders (`/orders`), Request a mechanic (`/request`), Settings (`/settings`) | `/orders` |
| Mechanic | Dashboard, My jobs, Job history, Settings | `/mechanic` |
| Admin | Dashboard, Requests, Mechanics, Users, SMS logs, Settings | `/admin` |
- The marketing landing page `/`, its Navbar, marketing Footer, WhatsApp float, 24/7 emergency call button and push prompt marketing are for VISITORS only. A signed-in user hitting `/` is redirected to their home.
- One shared `AppShell` (sidebar on desktop, drawer + top bar on mobile) used by client, mechanic and admin, configured per role; includes NotificationBell and user menu (settings, theme, sign out). Replaces AdminLayout/MechanicLayout duplication.
- A user holding admin AND mechanic gets a switch between the two shells; admin data never leaks into the mechanic view (mechanic view always filters by their own mechanic row).
- `/request` requires login; a visitor is sent to `/login` with return state and the filled form is kept (sessionStorage) and restored.
- `/orders` and `/request` are client-only (admins/mechanics redirected to their home).
- `useSEO`: marketing tags only on public routes; app routes get `<title>{Page} · Dial-a-Mechanic</title>` and `noindex`.
- Login: redirect AFTER roles are loaded, to `location.state.from` if allowed for that role, else the role home.

## Database contract (stream A builds it; others code against it)
- Only the database creates notifications. Frontend must NOT insert notifications or call notifyOrderCreated / notifyMechanicAssigned / notifyJobCompleted.
- Clients create requests with only their own fields; DB forces status pending, unpaid, no mechanic/costs. Booking limit: 3 per hour, 10 per day per client (DB raises a clear error message: show it).
- Client submits payment via RPC `submit_payment_reference(p_request_id uuid, p_reference text)` (sets payment_status 'pending' + reference). Never a direct update.
- Mechanic may update only: status (assigned→in_progress→completed), started_at, completed_at, final_cost on their assigned jobs. Admin may update anything.
- Client gets the assigned mechanic's full_name, phone, avatar_url ONLY via RPC `get_assigned_mechanic(p_request_id uuid)` (returns 0 or 1 row). Clients cannot select the mechanic's profiles row (no email).
- Once payment_status = 'paid', only an admin may change final_cost (DB error 'This job is already paid. Ask an admin to change the price.'). Hide/disable the price edit for mechanics on paid jobs.
- `get_user_role(s)` only return the caller's own roles (or any, for admins).
- SMS goes to the client_phone typed in the booking form (any number; owner decision).
- sync-to-zoho is called with `{ requestId }` only (verify_jwt on). Zoho is OFF for now.
- Mechanics can update only is_available and specializations on their mechanics row.

## Code rules
- No hard-coded colours (no hex/hsl literals or Tailwind palette classes like text-yellow-600, bg-slate-900); only theme tokens. No gradients/glows.
- One toast system (shadcn `useToast`/Toaster OR sonner, pick sonner only if already dominant; current dominant is shadcn toast: use that).
- Shared `statusConfig`/`StatusBadge`; remove copies. Remove `as any` for payment fields (types already include them). Remove unused files (NotificationPreferences only if truly unused after Settings work, NavLink.tsx, App.css, unused assets).
- Mobile first: every page works at 360px; no horizontal scroll.
- Empty, loading and error states on every list.
- `npx tsc --noEmit -p tsconfig.app.json`, `npm run lint` (no new errors in files you touch) and `npm run build` must pass.
- Do not push, deploy, or touch the live Supabase project. Commit locally on your branch with author already configured (brally-dev). No AI attribution in commits.

## Owner decisions after foundation (2026-11-29)
- SEO/structured data: REMOVE the aggregateRating (4.9/847), the named reviews, the old address call-a-mechanic.co.ke and all social accounts (@CallAMechanicKE, Facebook, Instagram) from index.html, useSEO, sitemap.xml, robots.txt. Site URL is `https://dialamechanic.vercel.app` (use `site.url`). Never invent ratings, reviews or counts anywhere on the site (also remove any made-up stats/testimonials on the landing page).
- Visitors may fill the /request form; on submit they log in or sign up and the booking is created with what they typed (form kept in sessionStorage and restored after login). Already supported by the foundation routing.
- Logo tile: orange (primary) tile is approved.
- Mechanic live location: if the latest location update is older than 5 minutes, the client sees "Location not available right now" instead of a stale pin.
