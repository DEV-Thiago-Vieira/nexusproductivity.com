import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import type { DayKey } from "@/shared/lib/dates.ts";
import { initialState, validateState } from "@/shared/lib/storage.ts";
import { mergeStates, sameValue } from "@/features/sync/merge.ts";
import { parseServerState, resolvePull, summarize, type SyncMeta, type SyncStatus } from "@/features/sync/sync.ts";
import type { AppState } from "@/shared/lib/types.ts";
import { forgetAccountOnDevice, readBase, readMeta, writeBase, writeMeta } from "@/features/account/device-account";
import { endSession } from "@/features/account/end-session.ts";
import { useLocalePath } from "@/i18n/provider";

const PUSH_DELAY = 1000;
const NOTICE_MS = 3500;
const CONFLICT_NOTICE_MS = 9000;

type Job = "pull" | "push";

export type SyncConflict = {
  account: ReturnType<typeof summarize>;
  device: ReturnType<typeof summarize>;
};

export type SyncNotice = "remoteUpdate" | "merged" | { conflicts: number };

const isOnline = () => navigator.onLine !== false;

function parseBase(raw: string | null, today: DayKey): AppState | null {
  try {
    return raw ? validateState(JSON.parse(raw), today) : null;
  } catch {
    return null;
  }
}

export function useSync(state: AppState, replace: (state: AppState) => AppState, today: DayKey) {
  const { data: session, status: authStatus } = useSession();
  const path = useLocalePath();
  const userId = authStatus === "authenticated" ? (session?.user?.id ?? null) : null;

  const [status, setStatus] = useState<SyncStatus>("idle");
  const [ready, setReady] = useState(false);
  const [linked, setLinked] = useState(() => readMeta() !== null);
  const [conflict, setConflict] = useState<SyncConflict | null>(null);
  const [notice, setNotice] = useState<SyncNotice | null>(null);

  const meta = useRef<SyncMeta | null>(null);
  const stateRef = useRef(state);
  const seen = useRef<string | null>(null);
  const synced = useRef<string | null>(null);
  const pending = useRef<{ state: AppState; revision: number } | null>(null);
  const busy = useRef(false);
  const queued = useRef<Job | null>(null);
  const generation = useRef(0);
  const runRef = useRef<(job: Job) => void>(() => {});

  const setSynced = useCallback((value: string | null) => {
    synced.current = value;
    writeBase(value);
  }, []);

  const saveMeta = useCallback((next: SyncMeta | null) => {
    meta.current = next;
    writeMeta(next);
    setLinked(next !== null);
  }, []);

  useEffect(() => {
    meta.current = readMeta();
    synced.current = readBase();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), typeof notice === "object" ? CONFLICT_NOTICE_MS : NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!userId) return;
    const gen = ++generation.current;
    const current = () => gen === generation.current;

    const fail = () => setStatus(isOnline() ? "error" : "offline");

    const adopt = (server: AppState | null, revision: number) => {
      const next = replace(server ?? initialState(today));
      const serialized = JSON.stringify(next);
      stateRef.current = next;
      seen.current = serialized;
      setSynced(server ? JSON.stringify(server) : null);
      const dirty = serialized !== synced.current;
      saveMeta({ userId, revision, dirty });
      setReady(true);
      if (dirty) runRef.current("push");
      else setStatus("synced");
    };

    const merge = (server: AppState, revision: number) => {
      const result = mergeStates(parseBase(synced.current, today), stateRef.current, server, today);
      const next = replace(result.state);
      stateRef.current = next;
      seen.current = JSON.stringify(next);
      setSynced(JSON.stringify(server));
      const dirty = !sameValue(next, server);
      saveMeta({ userId, revision, dirty });
      setReady(true);
      setNotice(result.conflicts > 0 ? { conflicts: result.conflicts } : "merged");
      if (dirty) runRef.current("push");
      else setStatus("synced");
    };

    const push = async (base: number) => {
      const sent = JSON.stringify(stateRef.current);
      const res = await fetch("/api/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: stateRef.current, baseRevision: base }),
      });
      if (!current()) return;
      if (res.status === 409) {
        const server = parseServerState(await res.json(), today);
        if (!current()) return;
        if (!server) return fail();
        if (server.state) return merge(server.state, server.revision);
        return adopt(null, server.revision);
      }
      if (!res.ok) return fail();
      const body: unknown = await res.json();
      const revision = (body as { revision?: unknown } | null)?.revision;
      if (!current()) return;
      if (!Number.isInteger(revision)) return fail();
      setSynced(sent);
      const dirty = JSON.stringify(stateRef.current) !== sent;
      saveMeta({ userId, revision: revision as number, dirty });
      setReady(true);
      if (dirty) queued.current ??= "push";
      else setStatus("synced");
    };

    const pull = async () => {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!current()) return;
      if (!res.ok) return fail();
      const server = parseServerState(await res.json(), today);
      if (!current()) return;
      if (!server) return fail();
      const local = stateRef.current;
      const action = resolvePull({ meta: meta.current, userId, local, server });
      switch (action.type) {
        case "none":
          setSynced(JSON.stringify(local));
          setReady(true);
          setStatus("synced");
          return;
        case "push":
          return push(action.baseRevision);
        case "reset":
          return adopt(null, action.revision);
        case "adopt":
          adopt(server.state, server.revision);
          if (action.notify) setNotice("remoteUpdate");
          return;
        case "merge":
          if (server.state) return merge(server.state, server.revision);
          return adopt(null, server.revision);
        case "ask":
          if (!server.state) return;
          pending.current = { state: server.state, revision: server.revision };
          setConflict({ account: summarize(server.state), device: summarize(local) });
      }
    };

    const run = async (job: Job) => {
      if (!current()) return;
      if (busy.current) {
        queued.current = job === "pull" || queued.current === "pull" ? "pull" : "push";
        return;
      }
      if (!isOnline()) {
        queued.current = null;
        setStatus("offline");
        return;
      }
      busy.current = true;
      setStatus("syncing");
      try {
        if (job === "pull") await pull();
        else await push(meta.current?.userId === userId ? meta.current.revision : 0);
      } catch {
        if (current()) fail();
      } finally {
        busy.current = false;
      }
      const next = queued.current;
      queued.current = null;
      if (next && current()) void run(next);
    };

    runRef.current = (job) => void run(job);

    const refresh = () => {
      if (document.visibilityState === "visible" && !pending.current) runRef.current("pull");
    };
    const offline = () => setStatus("offline");

    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", offline);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      generation.current = gen + 1;
      runRef.current = () => {};
      busy.current = false;
      queued.current = null;
      pending.current = null;
      setReady(false);
      setConflict(null);
      setStatus("idle");
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [userId, replace, saveMeta, setSynced, today]);

  useEffect(() => {
    stateRef.current = state;
    const serialized = JSON.stringify(state);
    if (seen.current === null) {
      seen.current = serialized;
      return;
    }
    if (serialized === seen.current) return;
    seen.current = serialized;
    const current = meta.current;
    if (!current) return;
    const dirty = serialized !== synced.current;
    if (dirty !== current.dirty) saveMeta({ ...current, dirty });
    if (!dirty || !userId || !ready) return;
    const timer = window.setTimeout(() => runRef.current("push"), PUSH_DELAY);
    return () => window.clearTimeout(timer);
  }, [state, userId, ready, saveMeta]);

  const resolveConflict = (keep: "account" | "device") => {
    const choice = pending.current;
    pending.current = null;
    setConflict(null);
    if (!choice || !userId) return;
    if (keep === "account") {
      const next = replace(choice.state);
      const serialized = JSON.stringify(next);
      stateRef.current = next;
      seen.current = serialized;
      setSynced(JSON.stringify(choice.state));
      saveMeta({ userId, revision: choice.revision, dirty: serialized !== synced.current });
      setReady(true);
      setStatus("synced");
      if (serialized !== synced.current) runRef.current("push");
      return;
    }
    setSynced(null);
    saveMeta({ userId, revision: choice.revision, dirty: true });
    setReady(true);
    runRef.current("push");
  };

  const hasPendingChanges = () => meta.current?.dirty === true;

  const logout = async () => {
    await endSession();
    generation.current++;
    runRef.current = () => {};
    meta.current = null;
    replace(initialState(today));
    forgetAccountOnDevice(path("home"));
  };

  return {
    user: userId ? (session?.user ?? null) : null,
    authStatus,
    status,
    linked,
    conflict,
    notice,
    dismissNotice: () => setNotice(null),
    resolveConflict,
    hasPendingChanges,
    logout,
  };
}
