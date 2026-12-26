import { withBasePath } from "@/lib/base-path";

/** Normalizes an internal `next` path for the static build (trailing slash). */
export function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard/";
  const match = value.match(/^([^?#]*)(.*)$/);
  const path = match?.[1] || "/";
  const suffix = match?.[2] || "";
  return `${path.endsWith("/") ? path : `${path}/`}${suffix}`;
}

export function authCallbackUrl(next: string): string {
  return `${window.location.origin}${withBasePath("/auth/callback/")}?next=${encodeURIComponent(safeNextPath(next))}`;
}
