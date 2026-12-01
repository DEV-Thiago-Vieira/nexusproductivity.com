"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { signIn, useSession } from "next-auth/react";
import type { Dictionary } from "@/i18n/dictionaries/index.ts";
import { useLocalePath, useT } from "@/i18n/provider";
import { WELCOME_KEY } from "@/features/support/prompt.ts";
import { passwordStrength, type PasswordStrength } from "./password-strength.ts";
import { EyeIcon, EyeOffIcon, GoogleIcon } from "@/shared/ui/icons";
import { SURFACE } from "@/shared/ui/ui";

type Mode = "login" | "register";

const MIN_PASSWORD = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = Dictionary["auth"]["errors"];

function oauthMessage(code: string | null, e: Errors) {
  if (!code) return null;
  if (code === "OAuthAccountNotLinked") return e.oauthNotLinked;
  if (code === "AccessDenied") return e.oauthDenied;
  return e.oauthFailed;
}

const INPUT =
  "h-12 w-full rounded-xl bg-white px-3.5 text-base text-stone-900 ring-1 ring-stone-200 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-stone-300";

type FieldProps = { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>;

function Field({ label, hint, action, ...input }: FieldProps & { action?: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-stone-600">{label}</span>
      <span className="relative">
        <input {...input} className={action ? `${INPUT} pr-12` : INPUT} />
        {action}
      </span>
      {hint && <span className="text-[12px] text-stone-400">{hint}</span>}
    </label>
  );
}

const STRENGTH: Record<PasswordStrength, { bars: number; color: string; text: string }> = {
  weak: { bars: 1, color: "bg-red-500", text: "text-red-600" },
  medium: { bars: 2, color: "bg-amber-500", text: "text-amber-600" },
  strong: { bars: 3, color: "bg-emerald-500", text: "text-emerald-600" },
};

function StrengthMeter({ password }: { password: string }) {
  const t = useT().auth.strength;
  const strength = passwordStrength(password);
  if (!strength) return null;
  const { bars, color, text } = STRENGTH[strength];
  return (
    <div className="-mt-2 flex flex-col gap-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${n <= bars ? color : "bg-stone-200"}`} />
        ))}
      </div>
      <p className="text-[12px] leading-snug text-stone-500">
        {t.label}: <strong className={`font-semibold ${text}`}>{t[strength]}</strong>
        {strength !== "strong" && <span className="block text-stone-400">{t.tip}</span>}
      </p>
    </div>
  );
}

function PasswordField(props: FieldProps) {
  const [visible, setVisible] = useState(false);
  const t = useT().auth;
  const Icon = visible ? EyeOffIcon : EyeIcon;
  return (
    <Field
      {...props}
      type={visible ? "text" : "password"}
      action={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.hidePassword : t.showPassword}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-stone-400 transition hover:text-stone-700"
        >
          <Icon className="size-4.5" />
        </button>
      }
    />
  );
}

function validate(mode: Mode, email: string, password: string, e: Errors) {
  if (!EMAIL.test(email)) return e.invalidEmail;
  if (mode === "register" && password.length < MIN_PASSWORD) return e.shortPassword(MIN_PASSWORD);
  if (password === "") return e.missingPassword;
  return null;
}

function rememberWelcome() {
  try {
    localStorage.setItem(WELCOME_KEY, "1");
  } catch {}
}

function registerError(status: number, e: Errors) {
  if (status === 400) return e.registerInvalid;
  if (status === 409) return e.registerTaken;
  return e.registerFailed;
}

async function register(name: string, email: string, password: string) {
  const res = await fetch("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...(name ? { name } : {}), email, password }),
  });
  return res.ok ? null : res.status;
}

export function AuthForm({ oauthError }: { oauthError: string | null }) {
  const { status } = useSession();
  const path = useLocalePath();
  const { auth: t, common } = useT();
  const e = t.errors;
  const home = path("home");
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(() => oauthMessage(oauthError, e));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "authenticated") window.location.replace(home);
  }, [status, home]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const invalid = validate(mode, cleanEmail, password, e);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        const failed = await register(name.trim(), cleanEmail, password);
        if (failed !== null) {
          if (failed === 409) setMode("login");
          setError(registerError(failed, e));
          return;
        }
      }
      const res = await signIn("credentials", { email: cleanEmail, password, redirect: false });
      if (res?.error) {
        setError(mode === "register" ? e.registeredButFailed : e.wrongCredentials);
        if (mode === "register") setMode("login");
        return;
      }
      if (mode === "register") rememberWelcome();
      window.location.replace(home);
    } catch {
      setError(e.offline);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn("google", { redirectTo: home });
    } catch {
      setError(e.offline);
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <div className="text-center">
        <p className="text-2xl font-bold tracking-tight text-stone-900">Nexus</p>
        <p className="mt-1 text-sm leading-relaxed text-stone-500">
          {t.intro}
        </p>
      </div>

      <div className={`${SURFACE} flex flex-col gap-5 p-5`}>
        <div role="tablist" aria-label={t.tabs} className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
          {(
            [
              ["login", t.signIn],
              ["register", t.register],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => switchMode(value)}
              className={`h-10 rounded-lg text-sm font-semibold transition ${
                mode === value ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {mode === "register" && (
            <Field
              label={t.name}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          )}
          <Field
            label={t.email}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <PasswordField
            label={t.password}
            name="password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
            minLength={mode === "register" ? MIN_PASSWORD : undefined}
            hint={mode === "register" ? t.passwordHint(MIN_PASSWORD) : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "register" && <StrengthMeter password={password} />}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50/60 px-3.5 py-2.5 text-[13px] leading-snug text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-12 rounded-xl bg-stone-900 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:opacity-60"
          >
            {busy ? t.wait : mode === "register" ? t.register : t.signIn}
          </button>
        </form>

        <div className="flex items-center gap-3 text-[12px] text-stone-400" aria-hidden>
          <span className="h-px flex-1 bg-stone-200" />
          {t.or}
          <span className="h-px flex-1 bg-stone-200" />
        </div>

        <button
          type="button"
          onClick={google}
          disabled={busy}
          className="flex h-12 items-center justify-center gap-2.5 rounded-xl bg-white text-sm font-semibold text-stone-800 ring-1 ring-stone-200 transition hover:bg-stone-50 disabled:opacity-60"
        >
          <GoogleIcon className="size-4.5" />
          {t.google}
        </button>
      </div>

      <Link href={home} className="mx-auto rounded-xl px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-200/50 hover:text-stone-800">
        {t.continueWithout}
      </Link>

      <nav className="mx-auto flex gap-4 text-[12px] text-stone-400">
        <Link href={path("privacy")} className="underline-offset-4 hover:text-stone-600 hover:underline">
          {common.privacyPolicy}
        </Link>
        <Link href={path("terms")} className="underline-offset-4 hover:text-stone-600 hover:underline">
          {common.terms}
        </Link>
      </nav>
    </main>
  );
}
