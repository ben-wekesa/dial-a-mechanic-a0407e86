/**
 * Request a mechanic (/request).
 *
 * Signed-in clients see it in the ClientLayout; visitors in the PublicLayout.
 * A visitor can fill the whole form: on submit it is saved to sessionStorage
 * and they go to /login (state.from = /request). After logging in they land
 * back here with the form restored, ready to submit with one click. The form
 * is never submitted automatically.
 *
 * Errors from the database (e.g. the booking limit) are shown by
 * useCreateRequest's toast; this page does not add a second one.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Info, Loader2, LocateFixed, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClientLayout } from "@/components/layout/ClientLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { FullPageLoader } from "@/components/shared/FullPageLoader";
import { serviceTypeIcons } from "@/components/services/ServiceCard";
import {
  DEFAULT_SERVICE_TYPE,
  SERVICE_TYPES,
  parseServiceParam,
  serviceTypeConfig,
  type ServiceType,
} from "@/components/services/serviceTypes";
import {
  clearRequestDraft,
  emptyRequestForm,
  loadRequestDraft,
  saveRequestDraft,
  toRequestInsert,
  validateRequestForm,
  type RequestFormErrors,
  type RequestFormValues,
} from "@/components/services/requestForm";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCreateRequest } from "@/hooks/useServiceRequests";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

type TextField = Exclude<keyof RequestFormValues, "serviceType" | "lat" | "lng">;

export default function RequestService() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user, profile, loading: authLoading } = useAuth();
  const createRequest = useCreateRequest();

  // Restore a saved draft (visitor came back from /login) once, on mount.
  const [initialDraft] = useState(() => loadRequestDraft());
  const [restored, setRestored] = useState(!!initialDraft);
  const [form, setForm] = useState<RequestFormValues>(
    () => initialDraft ?? emptyRequestForm(parseServiceParam(searchParams.get("service")) ?? DEFAULT_SERVICE_TYPE),
  );
  const [errors, setErrors] = useState<RequestFormErrors>({});
  const [locating, setLocating] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Fill empty contact fields from the profile. Never overwrite what the
  // visitor typed before logging in.
  useEffect(() => {
    if (!profile) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || profile.full_name || "",
      phone: prev.phone || profile.phone || "",
      email: prev.email || profile.email || user?.email || "",
    }));
  }, [profile, user?.email]);

  const setField = (field: TextField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const setServiceType = (serviceType: ServiceType) => setForm((prev) => ({ ...prev, serviceType }));

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not available",
        description: "This browser cannot share your location. Type the address instead.",
        variant: "destructive",
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocating(false);
        setForm((prev) => ({
          ...prev,
          lat: latitude,
          lng: longitude,
          location: prev.location.trim() || `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
        }));
        setErrors((prev) => ({ ...prev, location: undefined }));
      },
      () => {
        setLocating(false);
        toast({
          title: "Could not get your location",
          description: "Allow location access, or type the address instead.",
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const clearPin = () => setForm((prev) => ({ ...prev, lat: null, lng: null }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateRequestForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(first)?.focus();
      return;
    }

    if (!user) {
      saveRequestDraft(form);
      navigate("/login", {
        state: { from: { pathname: location.pathname, search: location.search, hash: "" } },
      });
      return;
    }

    try {
      const created = await createRequest.mutateAsync(toRequestInsert(form));
      clearRequestDraft();
      setCreatedId(created.id);
      window.scrollTo(0, 0);
    } catch {
      // useCreateRequest shows the database's message in a toast.
    }
  };

  // Signed-in clients get the app shell; visitors get the marketing frame.
  const Layout = user ? ClientLayout : PublicLayout;

  if (authLoading) return <FullPageLoader />;

  if (createdId) {
    return (
      <Layout>
        <Frame visitor={!user}>
          <div className="mx-auto max-w-lg rounded-xl border border-border bg-card p-6 text-center sm:p-8">
            <span className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-success/15">
              <CheckCircle2 className="h-6 w-6 text-success" aria-hidden />
            </span>
            <h1 className="text-2xl font-bold">Request sent</h1>
            <p className="mt-2 text-muted-foreground">
              Order <span className="font-mono font-semibold text-foreground">{site.mpesa.accountFor(createdId)}</span>{" "}
              is in. Our team will assign a mechanic and you can follow every step in My orders.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild>
                <Link to={`/orders?id=${createdId}`}>View my order</Link>
              </Button>
              <Button variant="outline" asChild>
                <a href={site.phoneHref}>Call us</a>
              </Button>
            </div>
          </div>
        </Frame>
      </Layout>
    );
  }

  const submitting = createRequest.isPending;

  return (
    <Layout>
      <Frame visitor={!user}>
        <div className="mx-auto max-w-3xl">
          <PageHeader
            title="Request a mechanic"
            description="Tell us about the car and where it is. We assign a mechanic and keep you updated."
          />

          {restored && user && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-secondary p-4 text-sm"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <p className="min-w-0 flex-1">
                Welcome back. Your details are filled in below. Check them, then press <strong>Send request</strong>.
              </p>
              <button
                type="button"
                onClick={() => setRestored(false)}
                className="rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <Section title="Service" description="What do you need?">
              <div role="radiogroup" aria-label="Service" className="grid gap-3 sm:grid-cols-3">
                {SERVICE_TYPES.map((type) => {
                  const Icon = serviceTypeIcons[type];
                  const selected = form.serviceType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setServiceType(type)}
                      className={cn(
                        "flex min-w-0 items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected ? "border-primary bg-primary/[0.14]" : "border-border hover:bg-accent",
                      )}
                    >
                      <Icon
                        className={cn("mt-0.5 h-5 w-5 shrink-0", selected ? "text-nav-active" : "text-muted-foreground")}
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold">{serviceTypeConfig[type].label}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                          {serviceTypeConfig[type].description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section title="Where is the car?" description="A street, estate or landmark helps the mechanic find you.">
              <Field id="location" label="Address or landmark" error={errors.location}>
                <Input
                  id="location"
                  placeholder="e.g. Westlands, near Sarit Centre"
                  value={form.location}
                  onChange={(e) => setField("location", e.target.value)}
                  aria-invalid={!!errors.location}
                  autoComplete="street-address"
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" onClick={handleUseMyLocation} disabled={locating}>
                  {locating ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <LocateFixed className="h-4 w-4" aria-hidden />
                  )}
                  {locating ? "Finding you" : "Use my current location"}
                </Button>
                {form.lat !== null && form.lng !== null && (
                  <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-border bg-secondary py-1 pl-3 pr-1 text-xs">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-nav-active" aria-hidden />
                    <span className="truncate tabular-nums">
                      Pinned {form.lat.toFixed(4)}, {form.lng.toFixed(4)}
                    </span>
                    <button
                      type="button"
                      onClick={clearPin}
                      className="rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label="Remove pinned location"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </span>
                )}
              </div>
            </Section>

            <Section title="Your car" description="Optional, but it helps the mechanic bring the right parts.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="carMake" label="Make">
                  <Input id="carMake" placeholder="e.g. Toyota" value={form.carMake} onChange={(e) => setField("carMake", e.target.value)} />
                </Field>
                <Field id="carModel" label="Model">
                  <Input id="carModel" placeholder="e.g. Fielder" value={form.carModel} onChange={(e) => setField("carModel", e.target.value)} />
                </Field>
                <Field id="carYear" label="Year" error={errors.carYear}>
                  <Input
                    id="carYear"
                    inputMode="numeric"
                    placeholder="e.g. 2014"
                    value={form.carYear}
                    onChange={(e) => setField("carYear", e.target.value.replace(/\D/g, "").slice(0, 4))}
                    aria-invalid={!!errors.carYear}
                  />
                </Field>
                <Field id="licensePlate" label="Number plate">
                  <Input
                    id="licensePlate"
                    placeholder="e.g. KDA 123A"
                    value={form.licensePlate}
                    onChange={(e) => setField("licensePlate", e.target.value.toUpperCase())}
                    autoCapitalize="characters"
                  />
                </Field>
              </div>
              <Field id="description" label="What is wrong?">
                <Textarea
                  id="description"
                  rows={4}
                  placeholder="Warning lights, noises, when it started..."
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </Field>
            </Section>

            <Section title="Your contact details" description="We send updates by SMS to this number.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="name" label="Full name" error={errors.name}>
                  <Input
                    id="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    aria-invalid={!!errors.name}
                  />
                </Field>
                <Field id="phone" label="Phone" error={errors.phone}>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="07XX XXX XXX"
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    aria-invalid={!!errors.phone}
                  />
                </Field>
                <Field id="email" label="Email" error={errors.email} className="sm:col-span-2">
                  <Input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    aria-invalid={!!errors.email}
                  />
                </Field>
              </div>
            </Section>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {user
                  ? "You pay by M-Pesa once the job is done."
                  : "Next, log in or create an account. Your form is kept."}
              </p>
              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {submitting ? "Sending" : user ? "Send request" : "Continue"}
              </Button>
            </div>
          </form>
        </div>
      </Frame>
    </Layout>
  );
}

/** Visitors get container padding (PublicLayout has none); the AppShell pads already. */
function Frame({ visitor, children }: { visitor: boolean; children: ReactNode }) {
  if (!visitor) return <>{children}</>;
  return <div className="container mx-auto px-4 py-8 sm:py-12">{children}</div>;
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div>
        <h2 className="text-base font-bold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
