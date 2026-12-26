/**
 * Base path used when the static site is served from a sub-path
 * (for example GitHub Pages project sites: /DivergentDict).
 * Empty for local development and root deployments.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");

export function withBasePath(path: string): string {
  if (!BASE_PATH || !path.startsWith("/")) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}

/** Link/query helper for the static dictionary word page. */
export function dictionaryWordHref(word: string): string {
  return `/dictionary/word/?w=${encodeURIComponent(word)}`;
}
