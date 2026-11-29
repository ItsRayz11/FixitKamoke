"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { accField } from "@/components/account/auth-fields";

/** The same two rules the server applies in src/lib/auth/password.ts (passwordProblem). */
const RULES: { text: string; test: (pw: string) => boolean }[] = [
  { text: "At least 10 characters", test: (pw) => pw.length >= 10 },
  { text: "Letters and numbers", test: (pw) => /[a-zA-Z]/.test(pw) && /\d/.test(pw) },
];

function Eye({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {open ? (
        <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>
      ) : (
        <><path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.4 3.3M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.5 4.5-1.2" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" /></>
      )}
    </svg>
  );
}

/**
 * Password box with a Show/Hide switch and a Caps Lock warning. With `rules`, a checklist under the box ticks off
 * the server's rules as the person types, so a weak password is fixed before the form is sent.
 */
export function PasswordInput({ id, name, autoComplete, rules = false }: { id: string; name: string; autoComplete: "current-password" | "new-password"; rules?: boolean }) {
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const [caps, setCaps] = useState(false);
  const listId = useId();
  const capsId = useId();
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  const describedBy = [rules ? listId : null, caps ? capsId : null].filter(Boolean).join(" ") || undefined;

  return (
    <>
      <div className="relative mt-1">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          required
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={describedBy}
          onChange={(e) => setValue(e.target.value)}
          onKeyUp={onKey}
          onKeyDown={onKey}
          onBlur={() => setCaps(false)}
          className={`${accField} !mt-0 pr-12`}
        />
        <button
          type="button"
          aria-label="Show password"
          aria-pressed={shown}
          aria-controls={id}
          onClick={() => setShown((s) => !s)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[var(--radius-sm)] text-muted transition-colors duration-[var(--dur-fast)] hover:text-text"
        >
          <Eye open={!shown} />
        </button>
      </div>
      {caps && <p id={capsId} role="status" className="auth-note mt-1.5 text-sm font-medium text-warn">Caps Lock is on</p>}
      {rules && (
        <ul id={listId} className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {RULES.map((r) => {
            const ok = r.test(value);
            return (
              <li key={r.text} className={`flex items-center gap-1.5 transition-colors duration-[var(--dur-base)] ${ok ? "text-ok" : "text-muted"}`}>
                <span aria-hidden="true" className={`auth-tick ${ok ? "is-on" : ""}`}>
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2 5 8.5l4.5-5" /></svg>
                </span>
                {r.text}<span className="sr-only">{ok ? ": done" : ": not yet"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
