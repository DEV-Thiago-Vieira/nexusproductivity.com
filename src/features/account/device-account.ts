import { toDayKey } from "@/shared/lib/dates.ts";
import { initialState, saveState } from "@/shared/lib/storage.ts";
import { parseSyncMeta, SYNC_BASE_KEY, SYNC_KEY, type SyncMeta } from "@/features/sync/sync.ts";

export function readMeta(): SyncMeta | null {
  try {
    return parseSyncMeta(localStorage.getItem(SYNC_KEY));
  } catch {
    return null;
  }
}

export function writeMeta(meta: SyncMeta | null) {
  try {
    if (meta) localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
    else localStorage.removeItem(SYNC_KEY);
  } catch {}
}

export function readBase(): string | null {
  try {
    return localStorage.getItem(SYNC_BASE_KEY);
  } catch {
    return null;
  }
}

export function writeBase(base: string | null) {
  try {
    if (base) localStorage.setItem(SYNC_BASE_KEY, base);
    else localStorage.removeItem(SYNC_BASE_KEY);
  } catch {}
}

export function forgetAccountOnDevice(home: string) {
  writeMeta(null);
  writeBase(null);
  saveState(initialState(toDayKey(new Date())));
  window.location.replace(home);
}
