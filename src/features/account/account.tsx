import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SyncStatus } from "@/features/sync/sync.ts";
import { useLocalePath, useT } from "@/i18n/provider";
import { CloudIcon, LogOutIcon, SettingsIcon, UserIcon } from "@/shared/ui/icons";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { SURFACE } from "@/shared/ui/ui";
import type { SyncConflict, SyncNotice } from "@/features/sync/use-sync";

export type AccountUser = { name?: string | null; email?: string | null; image?: string | null };

const STATUS_DOT: Record<SyncStatus, string> = {
  idle: "bg-stone-300",
  syncing: "bg-stone-400 motion-safe:animate-pulse",
  synced: "bg-emerald-500",
  offline: "bg-amber-500",
  error: "bg-red-500",
};

const ANON_DISMISS_KEY = "nexus:anon-notice-dismissed";

const HEADER_BUTTON =
  "relative flex size-10 items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-200/50 hover:text-stone-800";

function initials(user: AccountUser) {
  const source = user.name?.trim() || user.email || "";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Avatar({ user, className }: { user: AccountUser; className: string }) {
  const image = user.image?.startsWith("https://") ? user.image : null;
  return (
    <span
      aria-hidden
      style={image ? { backgroundImage: `url(${JSON.stringify(image)})` } : undefined}
      className={`flex shrink-0 items-center justify-center rounded-full bg-stone-200 bg-cover bg-center font-bold text-stone-600 ${className}`}
    >
      {image ? null : initials(user) || <UserIcon className="size-4" />}
    </span>
  );
}

export function SettingsButton() {
  const path = useLocalePath();
  const label = useT().account.settings;
  return (
    <Link href={path("settings")} aria-label={label} title={label} className={HEADER_BUTTON}>
      <SettingsIcon className="size-4.5" />
    </Link>
  );
}

export function AccountButton({
  user,
  status,
  hasPendingChanges,
  onLogout,
}: {
  user: AccountUser;
  status: SyncStatus;
  hasPendingChanges: () => boolean;
  onLogout: () => Promise<void>;
}) {
  const path = useLocalePath();
  const t = useT().account;
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = t.status[status];
  const dot = STATUS_DOT[status];

  const leave = async () => {
    if (!confirming && hasPendingChanges()) {
      setConfirming(true);
      return;
    }
    setLeaving(true);
    try {
      await onLogout();
    } catch {
      setLeaving(false);
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={t.button(user.name || user.email || t.connected, label)}
        aria-expanded={open}
        title={label}
        onClick={() => {
          setOpen((v) => !v);
          setConfirming(false);
        }}
        className={HEADER_BUTTON}
      >
        <Avatar user={user} className="size-7 text-[11px]" />
        <span aria-hidden className={`absolute right-1.5 bottom-1.5 size-2.5 rounded-full ring-2 ring-background ${dot}`} />
      </button>

      {open && (
        <div className={`${SURFACE} absolute top-12 right-0 z-30 w-72 p-4 motion-safe:animate-rise`}>
          <div className="flex items-center gap-3">
            <Avatar user={user} className="size-10 text-sm" />
            <div className="min-w-0 flex-1">
              {user.name && <p className="truncate text-[15px] font-bold tracking-tight text-stone-900">{user.name}</p>}
              {user.email && <p className="truncate text-[13px] text-stone-500">{user.email}</p>}
            </div>
            <ThemeToggle compact />
          </div>
          <p className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-stone-500" role="status">
            <CloudIcon className="mt-px size-4 shrink-0" />
            <span>
              <span className={`mr-1.5 inline-block size-2 -translate-y-px rounded-full ${dot}`} />
              {label}
            </span>
          </p>
          <Link
            href={path("settings")}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-semibold text-stone-700 transition hover:bg-stone-200/70"
          >
            <SettingsIcon />
            {t.settings}
          </Link>
          {confirming && (
            <p className="mt-3 rounded-xl bg-red-50/60 p-3 text-[13px] leading-snug text-stone-700">
              {t.pending}
            </p>
          )}
          <button
            type="button"
            onClick={leave}
            disabled={leaving}
            className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:opacity-60 ${
              confirming ? "bg-red-600 text-white hover:bg-red-700" : "bg-stone-100 text-stone-700 hover:bg-stone-200/70"
            }`}
          >
            <LogOutIcon />
            {leaving ? t.leaving : confirming ? t.leaveAnyway : t.signOut}
          </button>
          <p className="mt-2 text-center text-[12px] leading-snug text-stone-400">
            {t.signOutNote}
          </p>
        </div>
      )}
    </div>
  );
}

function wasDismissed() {
  try {
    return sessionStorage.getItem(ANON_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function AnonymousNotice() {
  const path = useLocalePath();
  const { account: t, common } = useT();
  const [hidden, setHidden] = useState(wasDismissed);

  if (hidden) {
    return (
      <p className="-mb-2 flex items-center gap-2 rounded-xl bg-stone-100 px-3.5 py-2.5 text-[13px] leading-snug text-stone-600">
        <CloudIcon className="size-4 shrink-0 text-stone-400" />
        <span className="min-w-0 flex-1">{t.anonShort}</span>
        <Link href={path("login")} className="shrink-0 font-semibold text-stone-900 underline-offset-4 hover:underline">
          {common.signIn}
        </Link>
      </p>
    );
  }

  const dismiss = () => {
    try {
      sessionStorage.setItem(ANON_DISMISS_KEY, "1");
    } catch {}
    setHidden(true);
  };

  return (
    <section
      aria-label={t.anonLabel}
      className="flex items-start gap-3.5 rounded-[1.25rem] bg-white p-4 ring-1 ring-stone-200/70 motion-safe:animate-rise"
    >
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
        <CloudIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold tracking-tight text-stone-900">{t.anonTitle}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-stone-500">
          {t.anonBody}
        </p>
        <div className="mt-3 flex gap-2">
          <Link
            href={path("login")}
            className="flex h-10 items-center rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition hover:bg-stone-700 active:scale-95"
          >
            {common.signIn}
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="h-10 rounded-xl px-3 text-sm font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          >
            {common.notNow}
          </button>
        </div>
      </div>
    </section>
  );
}

export function SyncConflictDialog({
  conflict,
  onResolve,
}: {
  conflict: SyncConflict;
  onResolve: (keep: "account" | "device") => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT().account;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="sync-conflict-title"
      onCancel={(e) => {
        e.preventDefault();
        onResolve("account");
      }}
      className={`${SURFACE} m-auto w-[calc(100%-2rem)] max-w-sm p-5 text-stone-800 backdrop:bg-stone-900/40 backdrop:backdrop-blur-sm`}
    >
      <p id="sync-conflict-title" className="text-lg font-bold tracking-tight text-stone-900">
        {t.conflictTitle}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-stone-500">
        {t.conflictBody}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          autoFocus
          onClick={() => onResolve("account")}
          className="flex flex-col items-start rounded-xl bg-stone-900 px-4 py-3 text-left text-white transition hover:bg-stone-700"
        >
          <span className="text-sm font-semibold">{t.keepAccount}</span>
          <span className="text-[13px] text-white/70">{t.summary(conflict.account.tasks, conflict.account.goals)} · {t.recommended}</span>
        </button>
        <button
          type="button"
          onClick={() => onResolve("device")}
          className="flex flex-col items-start rounded-xl bg-stone-100 px-4 py-3 text-left text-stone-800 transition hover:bg-stone-200/70"
        >
          <span className="text-sm font-semibold">{t.useDevice}</span>
          <span className="text-[13px] text-stone-500">{t.summary(conflict.device.tasks, conflict.device.goals)} · {t.replacesAccount}</span>
        </button>
      </div>
    </dialog>
  );
}

export function SyncToast({ notice, onClose }: { notice: SyncNotice | null; onClose: () => void }) {
  const t = useT().account;
  const conflict = typeof notice === "object" && notice !== null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--footer-height,4rem)+0.75rem)] z-30 flex justify-center px-4"
    >
      {notice &&
        (conflict ? (
          <p className="pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] leading-snug font-medium text-amber-900 shadow-lg ring-1 ring-amber-200 motion-safe:animate-rise">
            <span className="flex-1">{t.conflicts(notice.conflicts)}</span>
            <button type="button" onClick={onClose} aria-label={t.closeNotice} className="-m-1 rounded-lg p-1 text-amber-700 hover:bg-amber-100">
              ✕
            </button>
          </p>
        ) : (
          <p className="rounded-full bg-stone-900 px-4 py-2 text-[13px] font-medium text-white shadow-lg motion-safe:animate-rise">
            {t[notice]}
          </p>
        ))}
    </div>
  );
}
