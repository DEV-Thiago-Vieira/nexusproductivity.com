"use client";

import { useEffect, type ReactNode } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { syncServiceWorker } from "@/shared/lib/service-worker.ts";
import { watchReconnect } from "@/shared/lib/session-recovery.ts";
import { resendPush } from "@/features/reminders/browser-push.ts";

function useServiceWorker() {
  useEffect(() => {
    void syncServiceWorker(navigator.serviceWorker, {
      production: process.env.NODE_ENV === "production",
      release: process.env.NEXT_PUBLIC_RELEASE ?? "dev",
    });
  }, []);
}

function SessionEffects() {
  const { status, update } = useSession();

  useEffect(() => watchReconnect(window, status, update), [status, update]);

  useEffect(() => {
    if (status === "authenticated") void resendPush().catch(() => undefined);
  }, [status]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  useServiceWorker();
  return (
    <SessionProvider>
      <SessionEffects />
      {children}
    </SessionProvider>
  );
}
