import type { RouteKey } from "../../i18n/routing.ts";

const SETTINGS_PAGES: readonly RouteKey[] = ["privacy", "terms", "status", "support", "changelog"];

export type ReturnRoute = "settings" | null;

export function nextReturnRoute(current: ReturnRoute, from: RouteKey | null, to: RouteKey | null): ReturnRoute {
  if (to === null || !SETTINGS_PAGES.includes(to)) return null;
  if (from === "settings") return "settings";
  return from !== null && SETTINGS_PAGES.includes(from) ? current : null;
}
