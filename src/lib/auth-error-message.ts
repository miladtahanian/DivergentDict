export function authErrorKey(error: unknown): string {
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

  if (message.includes("email not confirmed")) return "auth.emailNotConfirmed";
  if (message.includes("invalid login credentials")) return "auth.loginError";
  if (message.includes("password should be")) return "auth.passwordTooShort";
  if (message.includes("already registered") || message.includes("user already exists")) {
    return "auth.registerError";
  }
  if (message.includes("rate limit") || message.includes("too many")) return "errors.rateLimited";
  if (message.includes("failed to fetch") || message.includes("network")) return "errors.network";
  if (message.includes("jwt") || message.includes("session")) return "errors.sessionExpired";
  return "errors.generic";
}
