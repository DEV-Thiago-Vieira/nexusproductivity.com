"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useLocalePath } from "@/i18n/provider";
import { routeFromPathname, type RouteKey } from "@/i18n/routing.ts";
import { nextReturnRoute, type ReturnRoute } from "@/shared/lib/return-route.ts";

let previous: RouteKey | null = null;
let returnRoute: ReturnRoute = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function ReturnTracker() {
  const pathname = usePathname();
  useEffect(() => {
    const route = routeFromPathname(pathname).route;
    returnRoute = nextReturnRoute(returnRoute, previous, route);
    previous = route;
    listeners.forEach((listener) => listener());
  }, [pathname]);
  return null;
}

export function BackLink({ fallback, label, className }: { fallback: string; label: string; className: string }) {
  const path = useLocalePath();
  const target = useSyncExternalStore(subscribe, () => returnRoute, () => null);
  return (
    <Link href={target ? path(target) : fallback} className={className}>
      {label}
    </Link>
  );
}
