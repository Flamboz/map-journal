"use client";

import { useEffect, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { lookupShareableUserEmail } from "../../lib/api";
import type { EventFormState } from "../../lib/eventForm";
import { useAuthSession } from "../../lib/useAuthSession";
import { FieldError, getFieldErrorProps } from "./FieldError";
import { LockIcon, UsersIcon } from "./icons";

type EventVisibilityFieldsProps = {
  form: UseFormReturn<EventFormState>;
  disabled?: boolean;
};

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const RECENT_EMAILS_KEY = "map-journal:shared-emails";
const MAX_RECENT = 15;

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function loadRecentEmails(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_EMAILS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function persistRecentEmail(email: string): string[] {
  try {
    const current = loadRecentEmails();
    const updated = [email, ...current.filter((e) => e !== email)].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_EMAILS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function EventVisibilityFields({ form, disabled = false }: EventVisibilityFieldsProps) {
  const { authToken, currentUserEmail } = useAuthSession();
  const visibility = useWatch({ control: form.control, name: "visibility" });
  const sharedWithEmails = useWatch({ control: form.control, name: "sharedWithEmails" });
  const sharedWithError = form.formState.errors.sharedWithEmails?.message;
  const isShared = visibility === "share_with";

  function handleVisibilityChange(nextVisibility: EventFormState["visibility"]) {
    form.setValue("visibility", nextVisibility, { shouldDirty: true, shouldValidate: true });
    if (nextVisibility === "share_with") {
      // The email input mounts with this change; move focus there once it exists.
      requestAnimationFrame(() => document.getElementById("event-share-email")?.focus());
    }
  }

  function setSharedWithEmails(nextSharedWithEmails: string[]) {
    form.setValue("sharedWithEmails", nextSharedWithEmails, { shouldDirty: true, shouldValidate: true });
  }
  const [pendingEmail, setPendingEmail] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [recentEmails, setRecentEmails] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setRecentEmails(loadRecentEmails());
  }, []);

  useEffect(() => {
    setAddError(null);
  }, [visibility]);

  async function handleAddRecipient() {
    const normalizedEmail = normalizeEmail(pendingEmail);

    if (!normalizedEmail) {
      setAddError("Enter an email address.");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setAddError("Enter a valid email address.");
      return;
    }

    if (!authToken) {
      setAddError("You need to sign in before sharing events.");
      return;
    }

    if (currentUserEmail && normalizedEmail === normalizeEmail(currentUserEmail)) {
      setAddError("You cannot share an event with your own email.");
      return;
    }

    if (sharedWithEmails.includes(normalizedEmail)) {
      setAddError("That email has already been added.");
      return;
    }

    setIsAdding(true);
    setAddError(null);

    try {
      const existingEmail = await lookupShareableUserEmail(authToken, normalizedEmail);
      if (!existingEmail) {
        setAddError("Only registered users can be added.");
        return;
      }

      setSharedWithEmails([...sharedWithEmails, existingEmail]);
      setRecentEmails(persistRecentEmail(existingEmail));
      setPendingEmail("");
      setShowSuggestions(false);
    } catch {
      setAddError("Unable to verify that email right now.");
    } finally {
      setIsAdding(false);
    }
  }

  function removeRecipient(emailToRemove: string) {
    setSharedWithEmails(sharedWithEmails.filter((email) => email !== emailToRemove));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm text-slate-700">
        {isShared ? (
          <UsersIcon className="h-4 w-4 shrink-0 text-slate-500" />
        ) : (
          <LockIcon className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <p id="event-visibility-status" className="min-w-0 flex-1">
          <span className="font-semibold text-slate-800">{isShared ? "Shared" : "Private"}</span>
          <span className="text-slate-500"> · {isShared ? "people you add can view it" : "only you can see it"}</span>
        </p>
        <button
          type="button"
          onClick={() => handleVisibilityChange(isShared ? "private" : "share_with")}
          disabled={disabled}
          aria-describedby="event-visibility-status"
          className="shrink-0 rounded-[var(--radius-md)] px-2 py-1 text-sm font-medium text-[color:var(--accent-weak-text)] transition hover:bg-[color:var(--paper-muted)] disabled:opacity-60 pointer-coarse:min-h-11"
        >
          {isShared ? "Make private" : "Share"}
        </button>
      </div>

      {isShared && (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-muted)] p-3">
          <p className="text-sm text-slate-700">Add emails of people with an account. They see this event on their map, read-only.</p>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                id="event-share-email"
                type="email"
                aria-label="Email of the person to share with"
                {...getFieldErrorProps("event-share-email-error", addError ?? sharedWithError)}
                value={pendingEmail}
                onChange={(event) => {
                  setPendingEmail(event.target.value);
                  if (addError) setAddError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void handleAddRecipient();
                  }
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                disabled={disabled || isAdding}
                placeholder="friend@example.com"
                className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
              />
              {showSuggestions && (() => {
                const needle = normalizeEmail(pendingEmail);
                const suggestions = recentEmails.filter(
                  (e) => !sharedWithEmails.includes(e) && (!needle || e.includes(needle)),
                );
                return suggestions.length > 0 ? (
                  <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-40 overflow-y-auto rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] shadow-[var(--shadow-soft)]">
                    {suggestions.map((email) => (
                      <li key={email}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setPendingEmail(email);
                            setShowSuggestions(false);
                          }}
                          className="w-full px-3 py-2 text-left text-sm text-slate-900 hover:bg-[color:var(--paper-muted)]"
                        >
                          {email}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null;
              })()}
            </div>
            <button
              type="button"
              onClick={() => void handleAddRecipient()}
              disabled={disabled || isAdding}
              className="rounded-[var(--radius-md)] bg-[color:var(--topbar-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--topbar-text)] transition hover:bg-[color:var(--topbar-ctrl-hover)] disabled:opacity-60"
            >
              {isAdding ? "Adding..." : "Add"}
            </button>
          </div>

          {(sharedWithEmails.length > 0 || addError || sharedWithError) && (
            <div className="space-y-2">
              {sharedWithEmails.length > 0 && (
                <div className="flex flex-wrap gap-2" aria-label="Shared with recipients">
                  {sharedWithEmails.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-2 rounded-full border border-[color:var(--accent-weak)] bg-[color:var(--accent-weak-bg)] px-3 py-1 text-sm text-[color:var(--accent-weak-text)]"
                    >
                      <span>{email}</span>
                      <button
                        type="button"
                        onClick={() => removeRecipient(email)}
                        disabled={disabled}
                        className="rounded-full border border-current px-1.5 text-xs"
                        aria-label={`Remove ${email}`}
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <FieldError id="event-share-email-error" message={addError ?? sharedWithError} className="text-sm text-red-600" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
