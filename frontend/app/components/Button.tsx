import type { ButtonHTMLAttributes, Ref } from "react";

export enum ButtonVariant {
  /** The one main action on a screen: save, edit, add. */
  Primary = "primary",
  /** A second choice next to a primary: cancel, keep editing. */
  Secondary = "secondary",
  /** Low-key text action. */
  Quiet = "quiet",
  /** Final, solid confirmation of something destructive. */
  Danger = "danger",
  /** Way into something destructive, kept quiet so it is not hit by accident. */
  DangerQuiet = "dangerQuiet",
}

const BASE_CLASS =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:min-h-11";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  [ButtonVariant.Primary]: "bg-[color:var(--accent-primary)] text-white hover:bg-[color:var(--accent-primary-strong)]",
  [ButtonVariant.Secondary]:
    "border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 hover:bg-[color:var(--paper-muted)]",
  [ButtonVariant.Quiet]: "text-slate-700 hover:bg-[color:var(--paper-muted)]",
  [ButtonVariant.Danger]: "bg-red-600 text-white hover:bg-red-700",
  [ButtonVariant.DangerQuiet]: "text-red-700 hover:bg-red-50",
};

/**
 * An inline text action or link ("Change", "Add end date", "View full"). Use it
 * on a <button> or <Link>; it is the only text-link look in the app.
 */
export const TEXT_LINK_CLASS =
  "inline-flex items-center gap-1 rounded-[var(--radius-md)] text-sm font-semibold text-[color:var(--accent-weak-text)] transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:min-h-11";

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
};

/** The button look as classes, for links that should look like buttons. */
export function buttonClassName({ variant = ButtonVariant.Secondary, fullWidth = false, className = "" }: ButtonStyleOptions = {}) {
  return `${BASE_CLASS} ${VARIANT_CLASS[variant]} ${fullWidth ? "w-full" : ""} ${className}`;
}

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> &
  ButtonStyleOptions & {
    ref?: Ref<HTMLButtonElement>;
  };

/** The app's text button. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant, fullWidth, className, type = "button", ref, ...props }: ButtonProps) {
  return <button ref={ref} type={type} className={buttonClassName({ variant, fullWidth, className })} {...props} />;
}
