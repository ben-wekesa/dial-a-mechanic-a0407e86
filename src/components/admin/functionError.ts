/**
 * Readable message from a supabase.functions.invoke() failure. Non-2xx
 * responses carry the function's JSON `{ error }` in `error.context`.
 *
 *   const { data, error } = await supabase.functions.invoke("send-sms", { body });
 *   if (error) throw new Error(await functionErrorMessage(error));
 */
export async function functionErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): Promise<string> {
  if (!error) return fallback;
  const context = (error as { context?: unknown }).context;
  if (context instanceof Response) {
    try {
      const body = await context.clone().json();
      if (body && typeof body.error === "string" && body.error) return body.error;
    } catch {
      // Not JSON; fall through.
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
