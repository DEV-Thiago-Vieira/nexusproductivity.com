import { BackLink } from "./back-link";

export const PAGE_MAIN = "mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+2rem)]";

export function PageHeader({ title, backHref, backLabel }: { title: string; backHref: string; backLabel: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-stone-200/60 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
      <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 px-4 py-3">
        <h1 className="truncate text-xl font-bold tracking-tight text-stone-900">{title}</h1>
        <BackLink
          fallback={backHref}
          label={backLabel}
          className="shrink-0 rounded-xl px-3 py-2 text-sm font-medium text-stone-500 hover:bg-stone-200/50 hover:text-stone-800"
        />
      </div>
    </header>
  );
}
