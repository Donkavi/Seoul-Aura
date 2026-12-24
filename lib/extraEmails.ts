/**
 * Extra addresses an admin adds to an order or pre-order. Every email to the
 * buyer about it is copied (cc) to them, e.g. a family member who is paying.
 * Client-safe, so the admin form and the API validate the same way.
 */

export const MAX_EXTRA_EMAILS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(v: string): boolean {
  return EMAIL_RE.test(v.trim());
}

/**
 * Checks and tidies a list from the admin: trimmed, lower-cased, no
 * duplicates, and never the buyer's own address (they already get it).
 */
export function normalizeExtraEmails(
  raw: unknown,
  customerEmail: string
): { emails: string[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: "Extra emails must be a list" };
  const own = customerEmail.trim().toLowerCase();
  const emails: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return { error: "Extra emails must be text" };
    const email = item.trim().toLowerCase();
    if (!email) continue;
    if (!isValidEmail(email)) return { error: `"${item}" isn't a valid email address` };
    if (email !== own && !emails.includes(email)) emails.push(email);
  }
  if (emails.length > MAX_EXTRA_EMAILS) return { error: `Add at most ${MAX_EXTRA_EMAILS} extra emails` };
  return { emails };
}
