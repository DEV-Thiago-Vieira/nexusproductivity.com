"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useT } from "@/i18n/provider";
import { ALERT, BUTTON } from "@/shared/ui/ui";
import { browserPushSupport, loadPublicKey, pushEnabledHere, requestPermission, turnOffPush, turnOnPush } from "./browser-push.ts";
import type { PushResult, PushSupport } from "./push.ts";

type Ready = { key: string; support: PushSupport; enabled: boolean };

type Problem = Exclude<PushResult, "enabled"> | Exclude<PushSupport, "supported">;

export function PushSection({ children }: { children: (content: ReactNode) => ReactNode }) {
  const t = useT().push;
  const [ready, setReady] = useState<Ready | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const key = await loadPublicKey();
      if (!key || !active) return;
      const support = browserPushSupport();
      const enabled = support === "supported" && (await pushEnabledHere());
      if (active) setReady({ key, support, enabled });
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return null;

  const toggle = async () => {
    const permission = ready.enabled ? null : requestPermission();
    setBusy(true);
    setProblem(null);
    try {
      if (!permission) {
        await turnOffPush();
        setReady({ ...ready, enabled: false });
        return;
      }
      const result = await turnOnPush(ready.key, permission);
      if (result === "enabled") setReady({ ...ready, enabled: true });
      else setProblem(result);
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  };

  const notice = ready.support === "supported" ? problem : ready.support;
  const message: Record<Problem, string> = {
    denied: t.denied,
    unconfigured: t.unconfigured,
    failed: t.failed,
    "ios-install": t.iosInstall,
    unsupported: t.unsupported,
  };

  return children(
    <>
      <p className="text-[13px] leading-relaxed text-stone-500">{ready.enabled ? t.enabled : t.body}</p>
      {notice && (
        <p role="alert" className={ALERT}>
          {message[notice]}
        </p>
      )}
      {ready.support === "supported" && (
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={ready.enabled}
          className={`${BUTTON} ${ready.enabled ? "bg-stone-100 text-stone-700 hover:bg-stone-200/70" : "bg-stone-900 text-white hover:bg-stone-700"}`}
        >
          {busy ? (ready.enabled ? t.disabling : t.enabling) : ready.enabled ? t.disable : t.enable}
        </button>
      )}
    </>,
  );
}
