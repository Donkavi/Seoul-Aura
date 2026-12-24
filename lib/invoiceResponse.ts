import { NextResponse } from "next/server";
import Settings from "@/models/Settings";
import { buildInvoicePdf, type InvoiceData, type StoreContact } from "@/lib/invoicePdf";

/** Store details from Admin › Settings that the invoice prints. */
export async function invoiceSettings(): Promise<{ contact: StoreContact; shippingFee?: number }> {
  const s = (await Settings.findOne().lean().catch(() => null)) as
    | { shippingFee?: number; contactPage?: StoreContact }
    | null;
  const c = s?.contactPage ?? {};
  return {
    contact: { email: c.email, phone: c.phone, whatsapp: c.whatsapp, address: c.address },
    shippingFee: s?.shippingFee,
  };
}

/** The PDF as a download named after the order. */
export async function invoiceResponse(data: InvoiceData, contact: StoreContact, origin: string) {
  const bytes = await buildInvoicePdf(data, { contact, origin });
  const name = `SeoulAura-Invoice-${data.reference.replace(/[^\w-]/g, "")}.pdf`;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
