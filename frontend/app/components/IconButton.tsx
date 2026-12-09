import type { ButtonHTMLAttributes, Ref } from "react";

export enum IconButtonVariant {
  /** Floats over the page or map: white circle with a soft shadow. */
  Surface = "surface",
  /** Sits on a photo: dark see-through circle with a white icon. */
  Overlay = "overlay",
  /** Sits inside a card or toolbar: no background until hovered. */
  Plain = "plain",
}

const BASE_CLASS =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11 pointer-coarse:w-11";

const VARIANT_CLASS: Record<IconButtonVariant, string> = {
  [IconButtonVariant.Surface]:
    "border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 shadow-md hover:bg-[color:var(--paper-muted)]",
  [IconButtonVariant.Overlay]: "bg-black/50 text-white hover:bg-black/70",
  [IconButtonVariant.Plain]: "text-slate-600 hover:bg-[color:var(--paper-muted)] hover:text-slate-900",
};

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "aria-label"> & {
  /** Required: an icon has no text for screen readers to read. */
  "aria-label": string;
  variant?: IconButtonVariant;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** A round button holding only an icon, at the same size and shape everywhere. */
export function IconButton({
  variant = IconButtonVariant.Surface,
  className = "",
  type = "button",
  ref,
  ...props
}: IconButtonProps) {
  return <button ref={ref} type={type} className={`${BASE_CLASS} ${VARIANT_CLASS[variant]} ${className}`} {...props} />;
}
