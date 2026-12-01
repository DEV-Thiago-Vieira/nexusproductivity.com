import { useRef, useState, type ChangeEvent } from "react";
import { readMeta, writeMeta } from "@/features/account/device-account";
import { useLocalePath, useT } from "@/i18n/provider";
import { toDayKey } from "@/shared/lib/dates.ts";
import { loadState, saveState } from "@/shared/lib/storage.ts";
import type { AppState } from "@/shared/lib/types.ts";
import { ALERT, BUTTON } from "@/shared/ui/ui";
import { BACKUP_MAX_BYTES, backupFileName, createBackup, parseBackup, type BackupSummary } from "./backup.ts";

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function BackupSection() {
  const path = useLocalePath();
  const { settings: t, common } = useT();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ state: AppState; summary: BackupSummary } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportData = () => {
    const today = toDayKey(new Date());
    download(createBackup(loadState(today), new Date()), backupFileName(today));
  };

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setPending(null);
    setError(null);
    if (!file) return;
    if (file.size > BACKUP_MAX_BYTES) return setError(t.importTooLarge);
    const result = parseBackup(await file.text(), toDayKey(new Date()));
    if ("error" in result) return setError(result.error === "tooLarge" ? t.importTooLarge : t.importInvalid);
    setPending(result);
  };

  const confirm = () => {
    if (!pending) return;
    setBusy(true);
    saveState(pending.state);
    const meta = readMeta();
    if (meta) writeMeta({ ...meta, dirty: true });
    window.location.assign(path("home"));
  };

  return (
    <>
      <p className="text-[13px] leading-relaxed text-stone-500">{t.backupBody}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={exportData} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
          {t.exportData}
        </button>
        <button type="button" onClick={() => input.current?.click()} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
          {t.importData}
        </button>
      </div>
      <input ref={input} type="file" accept="application/json,.json" onChange={choose} className="hidden" />
      {error && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}
      {pending && (
        <div className="flex flex-col gap-3 rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200/70">
          <p className="text-[15px] font-semibold text-stone-800">{t.importConfirm(pending.summary.tasks, pending.summary.goals)}</p>
          <p className="text-[13px] leading-relaxed text-stone-500">{t.importNote}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setPending(null)} disabled={busy} className={`${BUTTON} bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100`}>
              {common.cancel}
            </button>
            <button type="button" onClick={confirm} disabled={busy} className={`${BUTTON} bg-stone-900 text-white hover:bg-stone-700`}>
              {busy ? t.importing : t.importReplace}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
