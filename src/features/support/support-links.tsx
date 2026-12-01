import Link from "next/link";
import { useLocalePath, useT } from "@/i18n/provider";
import { HeartIcon } from "@/shared/ui/icons";

export function SupportNudge() {
  const path = useLocalePath();
  const t = useT().support;
  return (
    <p className="flex items-center justify-center gap-2 px-2 text-center text-[13px] leading-snug text-stone-400">
      <HeartIcon aria-hidden className="size-3.5 shrink-0 text-red-400" />
      <span>
        {t.nudge}{" "}
        <Link href={path("support")} className="font-semibold text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline">
          {t.nudgeLink}
        </Link>
      </span>
    </p>
  );
}

export function SupportButton() {
  const path = useLocalePath();
  const label = useT().support.promptLabel;
  return (
    <Link
      href={path("support")}
      aria-label={label}
      title={label}
      className="flex size-10 items-center justify-center rounded-xl text-stone-400 transition hover:bg-red-50 hover:text-red-500"
    >
      <HeartIcon className="size-4.5" />
    </Link>
  );
}
