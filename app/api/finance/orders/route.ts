import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import FinanceEntry from "@/models/FinanceEntry";
import Order from "@/models/Order";
import { ORDER_SALE_STATUSES, parseLedgerDate, roundMoney } from "@/lib/finance";
import { brandsFor, orderSaleLines, recordOrderSale, type SaleOrder } from "@/lib/orderSales";
import type { UnrecordedSale } from "@/types";

export const dynamic = "force-dynamic";

/** Confirmed/fulfilled/done orders not in the sales ledger yet, for the admin to record. */
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const recorded = await FinanceEntry.distinct("reference", { kind: "sale", reference: { $nin: [null, ""] } });
    const docs = (await Order.find({ status: { $in: ORDER_SALE_STATUSES }, orderNumber: { $nin: recorded } })
      .sort({ createdAt: -1 })
      .select("orderNumber customerName status createdAt items shippingFee total")
      .lean()) as unknown as SaleOrder[];

    const brands = await brandsFor(docs);
    const orders: UnrecordedSale[] = docs.map((o) => {
      const lines = orderSaleLines(o, brands).map((l) => ({ ...l, brand: l.brand ?? "" }));
      return {
        _id: o._id.toString(),
        source: "order",
        reference: o.orderNumber,
        customerName: o.customerName,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
        lines,
        total: roundMoney(lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)),
        unpricedCount: 0,
      };
    });
    return NextResponse.json(orders);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** { id, date? } → record one order by hand. A "done" or paid order is recorded as received. */
export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id, date } = await req.json();
    const o = (await Order.findById(id).lean()) as unknown as SaleOrder | null;
    if (!o) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (!ORDER_SALE_STATUSES.includes(o.status)) {
      return NextResponse.json({ error: `${o.orderNumber} is ${o.status}, not confirmed yet` }, { status: 400 });
    }
    if (await FinanceEntry.exists({ kind: "sale", reference: o.orderNumber })) {
      return NextResponse.json({ error: `${o.orderNumber} is already recorded` }, { status: 409 });
    }
    const added = await recordOrderSale(o, {
      createdBy: session.user?.email ?? "unknown",
      date: parseLedgerDate(date) ?? undefined,
    });
    if (!added) return NextResponse.json({ error: `${o.orderNumber} has no items to record` }, { status: 400 });
    return NextResponse.json({ added }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
