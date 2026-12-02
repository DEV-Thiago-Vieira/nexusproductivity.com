import { EyeIcon, EyeOffIcon } from "./icons";

export function EyeToggle({ shown, label, onToggle }: { shown: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={!shown}
      onClick={onToggle}
      className="ml-auto flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-stone-500 transition hover:bg-stone-200/50 hover:text-stone-800"
    >
      {shown ? <EyeIcon /> : <EyeOffIcon />}
      {label}
    </button>
  );
}
