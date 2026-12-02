import { useId, type CSSProperties, type Ref } from "react";
import { useT } from "@/i18n/provider";
import { CheckIcon, PencilIcon, TrashIcon } from "./icons";

export const SURFACE =
  "rounded-[1.25rem] bg-white shadow-[0_1px_2px_rgb(28_25_23/0.04),0_6px_20px_-6px_rgb(28_25_23/0.08)] ring-1 ring-stone-200/60";

export const BUTTON = "flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-60";

export const ALERT = "rounded-xl bg-red-50/60 px-3.5 py-2.5 text-[13px] leading-snug text-red-700";

export const CARD = `divide-y divide-stone-100 ${SURFACE}`;

const ROUNDED = "first:rounded-t-[1.25rem] last:rounded-b-[1.25rem]";

export const ROW = `bg-white ${ROUNDED}`;

export const SMALL_INPUT =
  "h-9 rounded-xl bg-white px-3 text-sm text-stone-900 ring-1 ring-stone-200 outline-none focus:ring-2 focus:ring-stone-300";

export const taskText = (done: boolean) =>
  `block text-base leading-6 break-words transition-colors duration-300 ${
    done ? "text-stone-400 line-through decoration-stone-300 decoration-2" : "text-stone-800"
  }`;

const ICON_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-xl text-stone-400 transition";

export function RoundCheckbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <span className="relative flex size-11 shrink-0 items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="peer size-6 cursor-pointer appearance-none rounded-full border-2 border-stone-300 transition-colors checked:border-emerald-500 checked:bg-emerald-500 hover:border-emerald-400 motion-safe:checked:animate-pop"
      />
      <CheckIcon className="pointer-events-none absolute size-4 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
    </span>
  );
}

export function ItemActions({ name, onEdit, onRemove }: { name: string; onEdit: () => void; onRemove: () => void }) {
  const t = useT();
  return (
    <div className="flex shrink-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:absolute [@media(hover:hover)]:top-1/2 [@media(hover:hover)]:right-12 [@media(hover:hover)]:-translate-y-1/2 [@media(hover:hover)]:rounded-xl [@media(hover:hover)]:bg-white [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:pointer-events-auto [@media(hover:hover)]:group-hover:pointer-events-auto">
      <button type="button" onClick={onEdit} aria-label={t.common.edit(name)} className={`${ICON_BUTTON} hover:bg-stone-100 hover:text-stone-700`}>
        <PencilIcon />
      </button>
      <button type="button" onClick={onRemove} aria-label={t.common.removeItem(name)} className={`${ICON_BUTTON} hover:bg-red-50 hover:text-red-600`}>
        <TrashIcon />
      </button>
    </div>
  );
}

export function FormActions({
  valid,
  onCancel,
  submitLabel,
}: {
  valid: boolean;
  onCancel: () => void;
  submitLabel?: string;
}) {
  const t = useT();
  return (
    <div className="ml-auto flex gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="h-11 rounded-xl px-4 text-sm font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
      >
        {t.common.cancel}
      </button>
      <button
        type="submit"
        disabled={!valid}
        className="h-11 rounded-xl bg-stone-900 px-5 text-sm font-semibold text-white hover:bg-stone-700 disabled:bg-stone-200 disabled:text-stone-400"
      >
        {submitLabel ?? t.common.save}
      </button>
    </div>
  );
}

export function ConfirmRemove({
  name,
  detail,
  onCancel,
  onConfirm,
  ref,
  style,
}: {
  name: string;
  detail: string;
  onCancel: () => void;
  onConfirm: () => void;
  ref?: Ref<HTMLLIElement>;
  style?: CSSProperties;
}) {
  const t = useT();
  return (
    <li
      ref={ref}
      style={style}
      role="alertdialog"
      aria-label={t.common.removeAsk(name)}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className={`${ROUNDED} flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 bg-red-50/60 py-2.5 pr-2.5 pl-4 motion-safe:animate-rise`}
    >
      <p className="min-w-0 flex-1 text-[15px] leading-snug text-stone-700">
        {t.common.removeBefore} <span className="font-semibold break-words text-stone-900">“{name}”</span>
        {t.common.removeAfter}
        <span className="block text-[13px] text-stone-500">{detail}</span>
      </p>
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="h-11 rounded-xl px-4 text-sm font-medium text-stone-600 hover:bg-white"
        >
          {t.common.cancel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
        >
          {t.common.remove}
        </button>
      </div>
    </li>
  );
}

export function SwitchRow({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <span id={id} className="text-[15px] text-stone-800">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        onClick={onChange}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60 ${
          checked ? "bg-emerald-500" : "bg-stone-300"
        }`}
      >
        <span
          aria-hidden
          className={`size-6 rounded-full bg-[#fff] shadow-sm transition-transform motion-reduce:transition-none ${checked ? "translate-x-5.5" : "translate-x-0.5"}`}
        />
      </button>
    </div>
  );
}
