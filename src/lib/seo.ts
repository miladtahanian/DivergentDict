export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      return new URL(raw).toString().replace(/\/+$/, "");
    } catch {
      // Fall through to the local default when the env value is malformed.
    }
  }
  return "http://localhost:3000";
}
