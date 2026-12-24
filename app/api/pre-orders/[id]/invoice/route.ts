import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import PreOrder from "@/models/PreOrder";
import { preOrderInvoice, type InvoicePreOrder } from "@/lib/invoices";
import { invoiceResponse, invoiceSettings } from "@/lib/invoiceResponse";

export const runtime = "nodejs";

/** Admin › Pre-orders: the request's invoice as a PDF. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const preOrder = await PreOrder.findById(params.id).lean<InvoicePreOrder>();
    if (!preOrder) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { contact, shippingFee } = await invoiceSettings();
    return await invoiceResponse(preOrderInvoice(preOrder, shippingFee ?? 350), contact, req.nextUrl.origin);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not create the invoice" }, { status: 500 });
  }
}
