import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import Order from "@/models/Order";
import { orderInvoice, type InvoiceOrder } from "@/lib/invoices";
import { invoiceResponse, invoiceSettings } from "@/lib/invoiceResponse";

export const runtime = "nodejs";

/** Admin › Orders: the order's invoice as a PDF. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const order = await Order.findById(params.id).lean<InvoiceOrder>();
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { contact } = await invoiceSettings();
    return await invoiceResponse(orderInvoice(order), contact, req.nextUrl.origin);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not create the invoice" }, { status: 500 });
  }
}
