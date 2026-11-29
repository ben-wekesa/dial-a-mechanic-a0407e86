/**
 * Log in / sign up. After sign-in the user is sent back to `location.state.from`
 * if their role may open it (canAccessPath), else to their role home. The
 * redirect waits until roles are loaded.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useLocation, type Location } from "react-router-dom";
import { AlertCircle, ArrowLeft, Info, Loader2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPath } from "@/lib/roles";
import { site } from "@/config/site";
import { friendlyAuthError } from "@/components/auth/authErrors";
import { cn } from "@/lib/utils";

type Mode = "login" | "signup";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, user, roles, loading, home } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupDone, setSignupDone] = useState(false);
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const fromLocation = (location.state as { from?: Partial<Location> } | null)?.from;
  const fromPath = fromLocation?.pathname
    ? `${fromLocation.pathname}${fromLocation.search ?? ""}${fromLocation.hash ?? ""}`
    : null;
  const fromRequest = fromLocation?.pathname === "/request";

  // Redirect once the user AND their roles are loaded (also covers a
  // signed-in user opening /login, and a successful sign-up with a session):
  // back to where they came from if their role may open it, else their home.
  useEffect(() => {
    if (loading || !user) return;
    const target = fromPath && canAccessPath(fromPath, roles) ? fromPath : home;
    navigate(target, { replace: true });
  }, [loading, user, roles, home, fromPath, navigate]);

  const switchMode = (next: string) => {
    setMode(next as Mode);
    setError(null);
    setSignupDone(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await signIn(loginData.email.trim(), loginData.password);
      // The effect above redirects once roles have loaded.
    } catch (err) {
      setError(friendlyAuthError(err, "login"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSignupDone(false);

    if (signupData.password !== signupData.confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      await signUp(signupData.email.trim(), signupData.password, signupData.name.trim(), signupData.phone.trim());
      // New accounts are clients: the effect above sends them to `from`
      // (if a client may open it) or the client home (/orders). If the
      // project asks for email confirmation there is no session yet.
      setSignupDone(true);
    } catch (err) {
      setError(friendlyAuthError(err, "signup"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Wrench className="h-6 w-6" aria-hidden />
          </span>
          <span>
            <span className="block text-xl font-bold">{site.name}</span>
            <span className="block text-sm text-muted-foreground">{site.tagline}</span>
          </span>
        </Link>

        <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <h1 className="text-xl font-bold">{mode === "login" ? "Log in" : "Create an account"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login" ? "Welcome back." : "It only takes a minute."}
          </p>

          {fromRequest && (
            <Message icon={Info} className="mt-4">
              Log in or create an account to send your request. Your form is saved and will be waiting for you.
            </Message>
          )}

          <Tabs value={mode} onValueChange={switchMode} className="mt-5">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Log in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>

            {error && (
              <Message icon={AlertCircle} tone="error" className="mt-4">
                {error}
              </Message>
            )}

            <TabsContent value="login" className="mt-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <Field id="login-email" label="Email">
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    required
                  />
                </Field>
                <Field id="login-password" label="Password">
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    required
                  />
                </Field>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {isLoading ? "Logging in" : "Log in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-5">
              {signupDone && !user ? (
                <Message icon={Info}>
                  Account created. If you are not signed in within a few seconds, check your email for a confirmation
                  link, then log in.
                </Message>
              ) : (
                <form onSubmit={handleSignup} className="space-y-4">
                  <Field id="signup-name" label="Full name">
                    <Input
                      id="signup-name"
                      autoComplete="name"
                      value={signupData.name}
                      onChange={(e) => setSignupData({ ...signupData, name: e.target.value })}
                      required
                    />
                  </Field>
                  <Field id="signup-email" label="Email">
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      value={signupData.email}
                      onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                      required
                    />
                  </Field>
                  <Field id="signup-phone" label="Phone" hint="Optional. We use it to reach you about your bookings.">
                    <Input
                      id="signup-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="07XX XXX XXX"
                      value={signupData.phone}
                      onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
                    />
                  </Field>
                  <Field id="signup-password" label="Password" hint="At least 6 characters.">
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      value={signupData.password}
                      onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                      required
                      minLength={6}
                    />
                  </Field>
                  <Field id="signup-confirm" label="Confirm password">
                    <Input
                      id="signup-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={signupData.confirmPassword}
                      onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                      required
                      minLength={6}
                    />
                  </Field>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {isLoading ? "Creating account" : "Create account"}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <p className="mt-6 text-center text-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Message({
  icon: Icon,
  tone = "info",
  className = "",
  children,
}: {
  icon: typeof Info;
  tone?: "info" | "error";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-lg border p-3 text-sm",
        tone === "error" ? "border-destructive/40 bg-destructive/10 text-foreground" : "border-border bg-secondary",
        className,
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "error" ? "text-destructive" : "text-muted-foreground")}
        aria-hidden
      />
      <p className="min-w-0">{children}</p>
    </div>
  );
}
