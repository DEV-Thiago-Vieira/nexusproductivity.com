"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { signIn, useSession } from "next-auth/react";
import type { SignInMethods } from "@/server/api/account.ts";
import { ACCOUNT_DELETE_CONFIRMATION } from "@/shared/lib/account-confirmation.ts";
import { LOCALE_NAMES } from "@/i18n/dictionaries/index.ts";
import { HTML_LANG, LOCALES, type Locale } from "@/i18n/locales.ts";
import { Avatar } from "./account";
import { forgetAccountOnDevice, readMeta } from "./device-account";
import { endSession } from "./end-session.ts";
import { PushSection } from "@/features/reminders/push-section";
import { switchLocale, useLocale, useLocalePath, useT } from "@/i18n/provider";
import { GoogleIcon, HeartIcon, LogOutIcon, TrashIcon } from "@/shared/ui/icons";
import { BackupSection } from "@/features/backup/backup-section";
import { InstallSection } from "@/shared/ui/install-prompt";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { ALERT, BUTTON, SURFACE } from "@/shared/ui/ui";
import { PAGE_MAIN, PageHeader } from "@/shared/ui/page-header";

function Section({ title, tone, children }: { title: string; tone?: "danger"; children: ReactNode }) {
  return (
    <section aria-label={title} className={`${SURFACE} flex flex-col gap-4 p-5 ${tone === "danger" ? "ring-red-200" : ""}`}>
      <h2 className={`text-[13px] font-bold tracking-wide uppercase ${tone === "danger" ? "text-red-600" : "text-stone-400"}`}>{title}</h2>
      {children}
    </section>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[12px] font-semibold text-stone-400">{label}</span>
      <span className="truncate text-[15px] text-stone-800">{value}</span>
    </div>
  );
}

function LanguagePicker() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useT().settings;

  const choose = (to: Locale) => {
    if (to === locale) return;
    switchLocale(pathname, to);
  };

  return (
    <div role="radiogroup" aria-label={t.languageLabel} className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 text-sm">
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          lang={HTML_LANG[option]}
          aria-checked={option === locale}
          onClick={() => choose(option)}
          className={`h-10 min-w-0 truncate rounded-lg px-2 font-medium transition ${
            option === locale ? "bg-white font-semibold text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
          }`}
        >
          {LOCALE_NAMES[option]}
        </button>
      ))}
    </div>
  );
}

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "";

function AppVersion() {
  const path = useLocalePath();
  const t = useT().settings;
  return (
    <Link
      href={path("changelog")}
      className="-mx-2 flex items-center justify-between gap-3 rounded-xl border-t border-stone-100 px-2 pt-4 pb-1 text-[14px] hover:text-stone-900"
    >
      <span className="text-stone-500">{t.version(APP_VERSION)}</span>
      <span className="font-semibold text-stone-700">{t.whatsNew} →</span>
    </Link>
  );
}

const NAME_MAX = 100;

function NameField({ name }: { name: string | null | undefined }) {
  const { update } = useSession();
  const { settings: t, common } = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = draft.trim().replace(/\s+/g, " ");
    if (clean === "" || clean.length > NAME_MAX) return setFailure(t.nameInvalid);
    setBusy(true);
    setFailure(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      if (!res.ok) throw new Error(String(res.status));
      await update({ name: clean });
      setEditing(false);
    } catch {
      setFailure(t.nameFailed);
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex items-end justify-between gap-3">
        {name ? <ReadOnly label={t.name} value={name} /> : <span className="text-[13px] text-stone-400">{t.name}</span>}
        <button
          type="button"
          onClick={() => {
            setDraft(name ?? "");
            setFailure(null);
            setEditing(true);
          }}
          className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-stone-600 hover:bg-stone-100 hover:text-stone-900"
        >
          {name ? t.editName : t.addName}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-[12px] font-semibold text-stone-400">{t.name}</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={NAME_MAX}
          autoComplete="name"
          autoFocus
          className="h-11 w-full rounded-xl bg-white px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-stone-300"
        />
      </label>
      {failure && (
        <p role="alert" className={ALERT}>
          {failure}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setEditing(false)} disabled={busy} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
          {common.cancel}
        </button>
        <button type="submit" disabled={busy} className={`${BUTTON} bg-stone-900 text-white hover:bg-stone-700`}>
          {common.save}
        </button>
      </div>
    </form>
  );
}

function GoogleLink() {
  const path = useLocalePath();
  const { settings: t, common } = useT();
  const [methods, setMethods] = useState<SignInMethods | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/account", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<SignInMethods>) : null))
      .then((value) => active && setMethods(value))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!methods) return null;

  const connect = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await signIn("google", { redirectTo: path("settings") });
    } catch {
      setFailure(t.googleFailed);
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setFailure(null);
    try {
      const res = await fetch("/api/account/google", { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      setMethods({ ...methods, google: false });
      setConfirming(false);
    } catch {
      setFailure(t.disconnectFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-t border-stone-100 pt-4">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[15px] text-stone-800">
          <GoogleIcon className="size-4.5" />
          {t.google}
        </span>
        {methods.google && <span className="text-[13px] font-semibold text-emerald-600">{t.googleConnected}</span>}
      </div>
      {failure && (
        <p role="alert" className={ALERT}>
          {failure}
        </p>
      )}
      {!methods.google ? (
        <>
          <p className="text-[13px] leading-relaxed text-stone-500">{t.googleNote}</p>
          <button type="button" onClick={connect} disabled={busy} className={`${BUTTON} bg-white text-stone-800 ring-1 ring-stone-200 hover:bg-stone-50`}>
            <GoogleIcon className="size-4.5" />
            {t.connectGoogle}
          </button>
        </>
      ) : !methods.password ? (
        <p className="text-[13px] leading-relaxed text-stone-500">{t.googleOnly}</p>
      ) : confirming ? (
        <>
          <p className="text-[13px] leading-relaxed text-stone-600">{t.disconnectConfirm}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
              {common.cancel}
            </button>
            <button type="button" onClick={disconnect} disabled={busy} className={`${BUTTON} bg-stone-900 text-white hover:bg-stone-700`}>
              {busy ? t.disconnecting : t.disconnectAnyway}
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
          {t.disconnectGoogle}
        </button>
      )}
    </div>
  );
}

function DeleteAccount() {
  const path = useLocalePath();
  const t = useT().settings;
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const confirmed = typed.trim().toUpperCase() === t.deleteWord;

  const remove = async () => {
    if (!confirmed) return;
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: ACCOUNT_DELETE_CONFIRMATION }),
      });
      if (!res.ok) throw new Error(String(res.status));
      await endSession();
      forgetAccountOnDevice(path("home"));
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <>
      <p className="text-[13px] leading-relaxed text-stone-500">
        {t.deleteBody}
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-stone-600">
          {t.deleteTypeBefore} <strong className="font-bold text-red-600">{t.deleteWord}</strong> {t.deleteTypeAfter}
        </span>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-12 w-full rounded-xl bg-white px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-red-300"
        />
      </label>
      {error && (
        <p role="alert" className={ALERT}>
          {t.deleteFailed}
        </p>
      )}
      <button
        type="button"
        onClick={remove}
        disabled={!confirmed || busy}
        className={`${BUTTON} bg-red-600 text-white hover:bg-red-700 disabled:cursor-not-allowed`}
      >
        <TrashIcon />
        {busy ? t.deleting : t.delete}
      </button>
    </>
  );
}

function SignOut() {
  const path = useLocalePath();
  const { settings, account } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pending = readMeta()?.dirty === true;

  const leave = async () => {
    setBusy(true);
    setError(false);
    try {
      await endSession();
      forgetAccountOnDevice(path("home"));
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <>
      <p className="text-[13px] leading-relaxed text-stone-500">
        {pending ? account.pending : account.signOutNote}
      </p>
      {error && (
        <p role="alert" className={ALERT}>
          {settings.signOutFailed}
        </p>
      )}
      <button type="button" onClick={leave} disabled={busy} className={`${BUTTON} bg-stone-100 text-stone-700 hover:bg-stone-200/70`}>
        <LogOutIcon />
        {busy ? account.leaving : account.signOut}
      </button>
    </>
  );
}

export function Settings() {
  const path = useLocalePath();
  const { data: session, status } = useSession();
  const user = status === "authenticated" ? session?.user : null;
  const { settings: t, common, support, push, status: { title: statusTitle } } = useT();

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t.title} backHref={path("home")} backLabel={common.back} />
      <main className={PAGE_MAIN}>

        {status === "loading" && <div className="h-40 animate-pulse rounded-[1.25rem] bg-white ring-1 ring-stone-200/60" />}

        {status === "unauthenticated" && (
          <Section title={t.account}>
            <p className="text-[13px] leading-relaxed text-stone-500">{t.anonymous}</p>
            <Link href={path("login")} className={`${BUTTON} bg-stone-900 text-white hover:bg-stone-700`}>
              {common.signIn}
            </Link>
          </Section>
        )}

        {user && (
          <>
            <Section title={t.account}>
              <div className="flex items-center gap-4">
                <Avatar user={user} className="size-14 text-lg" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <NameField name={user.name} />
                  {user.email && <ReadOnly label={t.email} value={user.email} />}
                </div>
              </div>
              <GoogleLink />
            </Section>

            <PushSection>{(content) => <Section title={push.title}>{content}</Section>}</PushSection>

            <Section title={t.session}>
              <SignOut />
            </Section>
          </>
        )}

        {status !== "loading" && (
          <Section title={t.appearance}>
            <ThemeToggle />
          </Section>
        )}

        {status !== "loading" && (
          <Section title={t.app}>
            <InstallSection />
            <AppVersion />
          </Section>
        )}

        {status !== "loading" && (
          <Section title={t.backup}>
            <BackupSection />
          </Section>
        )}

        <Section title={t.language}>
          <LanguagePicker />
        </Section>

        <Section title={support.title}>
          <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-stone-500">
            <HeartIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-red-400" />
            {support.settingsBody}
          </p>
          <Link href={path("support")} className={`${BUTTON} bg-red-50 text-red-600 hover:bg-red-100`}>
            {support.settingsLink}
          </Link>
        </Section>

        <Section title={t.legal}>
          <Link href={path("privacy")} className="text-sm font-semibold text-stone-700 underline-offset-4 hover:underline">
            {common.privacyPolicy}
          </Link>
          <Link href={path("terms")} className="text-sm font-semibold text-stone-700 underline-offset-4 hover:underline">
            {common.terms}
          </Link>
          <Link href={path("status")} className="text-sm font-semibold text-stone-700 underline-offset-4 hover:underline">
            {statusTitle}
          </Link>
        </Section>

        {user && (
          <Section title={t.danger} tone="danger">
            <DeleteAccount />
          </Section>
        )}
      </main>
    </div>
  );
}
