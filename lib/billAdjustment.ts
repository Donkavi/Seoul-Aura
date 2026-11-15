/**
 * A manual change an admin makes to an order's or pre-order's bill — a special
 * discount, an extra charge, a correction — always with a notice the customer
 * sees. Stored as a signed amount on top of the calculated bill (items +
 * delivery), so the bill still follows later price edits and the adjustment
 * is shown as its own line rather than silently baked into a number.
 */
export interface BillAdjustment {
  /** Added to the calculated total; negative is a reduction. */
  amount: number;
  /** Shown to the customer wherever the adjusted bill appears, and in the email. */
  notice: string;
  updatedAt?: Date | string;
}

/** One recorded change to the bill total, oldest first. */
export interface BillAdjustmentChange {
  previousTotal: number;
  newTotal: number;
  notice: string;
  changedAt: Date | string;
}

export function adjustmentAmount(adj?: { amount?: number } | null): number {
  return adj?.amount ?? 0;
}

/** "−Rs. 500" / "+Rs. 500" style label for the adjustment line. */
export function adjustmentLabel(amount: number): string {
  return amount < 0 ? "Bill adjustment (reduction)" : "Bill adjustment";
}

/**
 * Validates an admin's requested new total against the calculated bill and
 * returns the adjustment to store (0 means "back to the calculated bill").
 */
export function resolveBillChange(
  requestedTotal: unknown,
  notice: unknown,
  baseTotal: number,
  currentAmount: number
):
  | { unchanged: true }
  | { error: string }
  | { amount: number; notice: string; previousTotal: number; newTotal: number } {
  const newTotal = Math.round(Number(requestedTotal) * 100) / 100;
  if (!Number.isFinite(newTotal) || newTotal < 0) return { error: "Enter a valid bill total" };

  const previousTotal = baseTotal + currentAmount;
  if (newTotal === previousTotal) return { unchanged: true };

  const text = typeof notice === "string" ? notice.trim() : "";
  if (!text) return { error: "A notice is required when changing the bill — it's emailed to the customer." };

  return { amount: Math.round((newTotal - baseTotal) * 100) / 100, notice: text, previousTotal, newTotal };
}
