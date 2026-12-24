"use client";

import { useState } from "react";
import { Mail, Plus, X, Send, Check } from "lucide-react";
import { isValidEmail, MAX_EXTRA_EMAILS } from "@/lib/extraEmails";

/**
 * Who gets the buyer's emails for an order or pre-order: the buyer, plus any
 * extra addresses the admin adds (copied on every email). Extra addresses
 * save as soon as they're added or removed. "Resend" sends the email for the
 * saved status again, to everyone listed.
 */
export default function BuyerEmails({
  endpoint,
  customerEmail,
  initialExtraEmails,
  savedStatusLabel,
  statusUnsaved,
  onSaved,
}: {
  /** PATCH endpoint for this order / pre-order */
  endpoint: string;
  customerEmail: string;
  initialExtraEmails?: string[];
  /** Label of the status as saved, e.g. "Confirmed" */
  savedStatusLabel: string;
  /** The drawer has a status change that isn't saved yet */
  statusUnsaved: boolean;
  /** Lets the list behind the drawer pick up the change */
  onSaved?: () => void;
}) {
  const [emails, setEmails] = useState<string[]>(initialExtraEmails ?? []);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"save" | "resend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const patch = async (body: Record<string, unknown>) => {
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
    return data;
  };

  const saveEmails = async (next: string[]) => {
    setBusy("save");
    setError(null);
    try {
      const data = await patch({ extraEmails: next });
      setEmails(data?.extraEmails ?? next);
      onSaved?.();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const add = async () => {
    const email = draft.trim().toLowerCase();
    if (!email) return;
    if (!isValidEmail(email)) return setError(`"${draft.trim()}" isn't a valid email address`);
    if (email === customerEmail.toLowerCase() || emails.includes(email)) {
      return setError("That address already gets these emails");
    }
    if (emails.length >= MAX_EXTRA_EMAILS) return setError(`Add at most ${MAX_EXTRA_EMAILS} extra emails`);
    if (await saveEmails([...emails, email])) setDraft("");
  };

  const resend = async () => {
    setBusy("resend");
    setError(null);
    setSent(false);
    try {
      await patch({ resendStatusEmail: true });
      setSent(true);
      setTimeout(() => setSent(false), 4000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const recipients = 1 + emails.length;

  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-rose-600 mb-1">Email Recipients</h3>
      <p className="text-xs text-ink-500 mb-3">
        Extra addresses get a copy of every email sent to the buyer about this.
      </p>

      <div className="flex flex-wrap gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-50 border border-ink-100 px-3 py-1 text-xs text-ink-700">
          <Mail size={12} /> {customerEmail}
          <span className="text-ink-400">· buyer</span>
        </span>
        {emails.map((email) => (
          <span
            key={email}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-25 border border-rose-200 px-3 py-1 text-xs text-ink-800"
          >
            {email}
            <button
              type="button"
              onClick={() => saveEmails(emails.filter((e) => e !== email))}
              disabled={busy !== null}
              className="text-ink-400 hover:text-rose-600 disabled:opacity-50"
              aria-label={`Remove ${email}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>

      {emails.length < MAX_EXTRA_EMAILS && (
        <div className="flex gap-2">
          <input
            type="email"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Add an extra email address"
            className="input-field flex-1"
          />
          <button
            type="button"
            onClick={add}
            disabled={busy !== null || !draft.trim()}
            className="btn-outline inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus size={14} /> {busy === "save" ? "Saving…" : "Add"}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={resend}
          disabled={busy !== null || statusUnsaved}
          className="btn-outline inline-flex items-center gap-2 disabled:opacity-50"
        >
          {sent ? <Check size={14} /> : <Send size={14} />}
          {busy === "resend" ? "Sending…" : sent ? "Email sent" : `Resend “${savedStatusLabel}” email`}
        </button>
        <span className="text-xs text-ink-500">
          {statusUnsaved
            ? "Save the status change first. Saving sends its email."
            : `Goes to ${recipients} address${recipients === 1 ? "" : "es"}.`}
        </span>
      </div>

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </section>
  );
}
