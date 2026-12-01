import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/features/account/auth-form";
import { localeMetadata } from "../metadata";

export function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  return localeMetadata(params, "login", (meta) => ({ title: meta.login }));
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function SignInForm({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;
  return <AuthForm oauthError={typeof error === "string" ? error : null} />;
}

function FormPlaceholder() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4">
      <div className="h-96 animate-pulse rounded-[1.25rem] bg-white ring-1 ring-stone-200/60" />
    </main>
  );
}

export default function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<FormPlaceholder />}>
      <SignInForm searchParams={searchParams} />
    </Suspense>
  );
}
