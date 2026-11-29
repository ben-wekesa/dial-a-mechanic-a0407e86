/**
 * Plain-language messages for Supabase auth errors shown on the Login page.
 *   friendlyAuthError(error, "login")
 */
export function friendlyAuthError(error: unknown, mode: "login" | "signup"): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "";
  const message = raw.toLowerCase();

  if (message.includes("invalid login credentials")) return "Wrong email or password. Check them and try again.";
  if (message.includes("email not confirmed")) return "Please confirm your email first. Open the link we sent you, then log in.";
  if (message.includes("already registered") || message.includes("already been registered")) {
    return "An account with this email already exists. Log in instead.";
  }
  if (message.includes("password should be at least")) return "Use a password of at least 6 characters.";
  if (message.includes("unable to validate email") || message.includes("invalid email")) return "Enter a valid email address.";
  if (message.includes("rate limit") || message.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (message.includes("failed to fetch") || message.includes("network")) return "No connection. Check your internet and try again.";

  if (raw) return raw;
  return mode === "login" ? "Could not log you in. Try again." : "Could not create your account. Try again.";
}
