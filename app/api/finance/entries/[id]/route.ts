import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import FinanceEntry, { type IFinanceEntry } from "@/models/FinanceEntry";
import { isPooledPayer, normalizeEntry } from "@/lib/finance";

/**
 * The investment added alongside a partner-paid purchase ("Also add to
 * investments"). Newer ones carry the purchase's id; older ones are found by
 * what they were created with: same partner, day and amount, and the
 * "Paid for purchase: …" description.
 */
async function linkedInvestment(purchase: IFinanceEntry) {
  const byId = await FinanceEntry.findOne({ kind: "investment", purchaseId: purchase._id });
  if (byId || !purchase.paidBy) return byId;
  return FinanceEntry.findOne({
    kind: "investment",
    purchaseId: { $exists: false },
    paidBy: purchase.paidBy,
    date: purchase.date,
    amount: purchase.amount,
    description: `Paid for purchase: ${purchase.description}`,
  });
}

/**
 * Partial updates are fine (e.g. just `{ paymentStatus }` from the status
 * toggle): the body is laid over the stored entry and the result re-validated.
 * The kind never changes — delete and re-add instead.
 */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const entry = await FinanceEntry.findById(params.id);
    if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const result = normalizeEntry(entry.kind, { ...entry.toObject(), ...body });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });

    // Find the linked investment by the purchase as it was, before the edit.
    const investment = entry.kind === "purchase" ? await linkedInvestment(entry) : null;

    // Undefined keys in the normalized entry unset fields that no longer apply.
    entry.set(result.entry);
    await entry.save();

    // Keep the partner's investment in step with the purchase it came from.
    if (investment) {
      const e = result.entry;
      if (!e.paidBy || isPooledPayer(e.paidBy) || e.amount <= 0) {
        await investment.deleteOne();
      } else {
        investment.set({
          date: e.date,
          paidBy: e.paidBy,
          amount: e.amount,
          description: `Paid for purchase: ${e.description}`,
          purchaseId: entry._id,
        });
        await investment.save();
      }
    }
    return NextResponse.json(entry);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const entry = await FinanceEntry.findById(params.id);
    if (!entry) return NextResponse.json({ success: true });
    // Deleting a partner-paid purchase takes its investment with it.
    const investment = entry.kind === "purchase" ? await linkedInvestment(entry) : null;
    await entry.deleteOne();
    if (investment) await investment.deleteOne();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
