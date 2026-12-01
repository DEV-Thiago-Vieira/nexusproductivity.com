import type { DayKey } from "../../shared/lib/dates.ts";
import { remapIds } from "../../shared/lib/ids.ts";
import { validateState } from "../../shared/lib/storage.ts";
import type { AppState } from "../../shared/lib/types.ts";

export const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

const FORMAT = 1;

export type BackupSummary = { tasks: number; goals: number };

export type BackupResult = { state: AppState; summary: BackupSummary } | { error: "invalid" | "tooLarge" };

export function createBackup(state: AppState, now: Date): string {
  return JSON.stringify({ app: "nexus", format: FORMAT, exportedAt: now.toISOString(), state }, null, 2);
}

export const backupFileName = (today: DayKey) => `nexus-backup-${today}.json`;

export function parseBackup(text: string, today: DayKey): BackupResult {
  if (text.length > BACKUP_MAX_BYTES) return { error: "tooLarge" };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "invalid" };
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { error: "invalid" };
  const { app, format, state } = data as Record<string, unknown>;
  if (app !== "nexus" || format !== FORMAT) return { error: "invalid" };
  const valid = validateState(state, today);
  if (!valid) return { error: "invalid" };
  const imported = remapIds(valid);
  return { state: imported, summary: { tasks: imported.tasks.length, goals: imported.goals.length } };
}
