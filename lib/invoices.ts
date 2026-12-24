import { adjustmentAmount, adjustmentLabel, type BillAdjustment } from "@/lib/billAdjustment";
import { ORDER_STATUS_LABELS, orderPayment, paymentMethodLabel, type OrderStatus } from "@/lib/orderStatus";
import { paymentVisibility } from "@/lib/preOrderStatus";
import { lineSavings } from "@/lib/utils";
import { rupees, type InvoiceData, type InvoiceRow, type InvoicePaymentRow } from "@/lib/invoicePdf";

/**
 * Turns a stored order / pre-order into what the invoice prints. The money
 * follows the same rules as the admin drawer and the buyer emails, so the
 * PDF never disagrees with what the customer was told.
 */

const statusLabel = (s: string) => ORDER_STATUS_LABELS[s as OrderStatus] ?? s.charAt(0).toUpperCase() + s.slice(1);

const fmtDay = (d?: Date | string) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Colombo" })
    : undefined;

function adjustmentRow(adj?: BillAdjustment | null): InvoiceRow | null {
  const amount = adjustmentAmount(adj);
  if (!amount) return null;
  return {
    label: adjustmentLabel(amount),
    value: `${amount < 0 ? "-" : "+"}${rupees(Math.abs(amount))}`,
    style: amount < 0 ? "discount" : "normal",
  };
}

function stampFor(status: string, paid: number, total: number): InvoiceData["stamp"] {
  if (status === "rejected") return { text: "REJECTED", tone: "neutral" };
  if (status === "done" || (total > 0 && paid >= total)) return { text: "PAID", tone: "paid" };
  if (paid > 0) return { text: "PARTLY PAID", tone: "due" };
  return { text: "PAYMENT DUE", tone: "due" };
}

// ─── Orders ──────────────────────────────────────────────────────────────────
export interface InvoiceOrder {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  extraEmails?: string[];
  phoneNumber?: string;
  items: { name: string; price: number; quantity: number }[];
  subtotal: number;
  shippingFee: number;
  discount?: number;
  savings?: number;
  total: number;
  status: string;
  orderType?: string;
  subscriptionPlan?: string;
  shippingAddress?: { line1?: string; line2?: string; city?: string; district?: string; postalCode?: string };
  paymentMethod?: string;
  notes?: string;
  deliveryFeePaid?: boolean;
  estimatedDeliveryDate?: Date | string;
  billAdjustment?: BillAdjustment | null;
  createdAt: Date | string;
}

export function orderInvoice(o: InvoiceOrder): InvoiceData {
  const pay = orderPayment(o);
  const rejected = o.status === "rejected";
  const method = paymentMethodLabel(o.paymentMethod);

  const totals: InvoiceRow[] = [{ label: "Subtotal", value: rupees(o.subtotal) }];
  if (o.discount && o.discount > 0) totals.push({ label: "Discount", value: `-${rupees(o.discount)}`, style: "discount" });
  totals.push({ label: "Delivery charge", value: rupees(o.shippingFee) });
  const adj = adjustmentRow(o.billAdjustment);
  if (adj) totals.push(adj);
  totals.push({ label: "Total", value: rupees(o.total), style: "total" });
  if (!rejected) {
    totals.push({ label: "Paid to date", value: rupees(pay.paid), style: "muted" });
    totals.push({ label: "Balance due", value: rupees(pay.balance), style: "strong" });
  }

  const itemsDue = Math.max(0, o.total - o.shippingFee);
  const payments: InvoicePaymentRow[] = rejected
    ? []
    : [
        {
          label: "Delivery charge",
          detail: "Bank transfer, paid up front",
          value: rupees(o.shippingFee),
          state: pay.deliveryFeePaid ? "paid" : "due",
        },
        {
          label: "Items",
          detail: o.paymentMethod === "cod" ? "Cash on delivery" : method,
          value: rupees(itemsDue),
          state: pay.complete ? "paid" : "due",
        },
      ];

  const a = o.shippingAddress;
  const footnotes: string[] = [];
  if (o.savings && o.savings > 0) footnotes.push(`You saved ${rupees(o.savings)} against original prices.`);
  if (!rejected && !pay.complete && !pay.deliveryFeePaid) {
    footnotes.push("Your order is confirmed once the delivery charge is received by bank transfer.");
  }

  return {
    kindLabel: "Order",
    reference: o.orderNumber,
    placedAt: new Date(o.createdAt),
    statusLabel: statusLabel(o.status),
    stamp: stampFor(o.status, pay.paid, o.total),
    billTo: { name: o.customerName, email: o.customerEmail, phone: o.phoneNumber, extraEmails: o.extraEmails },
    deliverTo: a
      ? [[a.line1, a.line2].filter(Boolean).join(", "), [a.city, a.district].filter(Boolean).join(", "), a.postalCode ?? ""].filter(Boolean)
      : undefined,
    details: [
      { label: "Payment", value: method },
      ...(o.orderType === "subscription"
        ? [{ label: "Type", value: `Subscription${o.subscriptionPlan ? ` (${o.subscriptionPlan})` : ""}` }]
        : []),
      ...(o.estimatedDeliveryDate ? [{ label: "Est. delivery", value: fmtDay(o.estimatedDeliveryDate)! }] : []),
    ],
    lines: o.items.map((it) => ({
      title: it.name,
      quantity: it.quantity,
      unitPrice: it.price,
      amount: it.price * it.quantity,
    })),
    totals,
    payments,
    adjustmentNotice: o.billAdjustment?.amount ? o.billAdjustment.notice : undefined,
    customerNote: o.notes,
    footnotes,
    showBankDetails: true,
  };
}

// ─── Pre-orders ──────────────────────────────────────────────────────────────
export interface InvoicePreOrder {
  requestNumber: string;
  customerName: string;
  customerEmail: string;
  extraEmails?: string[];
  phoneNumber?: string;
  items: {
    productBrand?: string;
    productName: string;
    quantity: number;
    unitPrice?: number;
    comparePrice?: number;
    availability?: string;
  }[];
  origin?: string;
  notes?: string;
  status: string;
  estimatedAvailability?: string;
  balancePaymentMethod?: "cod" | "bank";
  depositPaid?: boolean;
  shippingAddress?: { line1?: string; city?: string; district?: string };
  shippingFee?: number;
  estimatedDeliveryDate?: Date | string;
  billAdjustment?: BillAdjustment | null;
  createdAt: Date | string;
}

export function preOrderInvoice(p: InvoicePreOrder, defaultDeliveryCharge: number): InvoiceData {
  const visibility = paymentVisibility(p.status);
  const done = p.status === "done";
  const rejected = p.status === "rejected";

  const available = p.items.filter((it) => it.availability !== "unavailable");
  const priced = available.filter((it) => it.unitPrice != null);
  const allPriced = available.length > 0 && priced.length === available.length;
  const subtotal = priced.reduce((s, it) => s + it.unitPrice! * it.quantity, 0);
  const savings = priced.reduce((s, it) => s + lineSavings(it.unitPrice!, it.comparePrice, it.quantity), 0);
  const delivery = p.shippingFee ?? defaultDeliveryCharge;
  const adjust = adjustmentAmount(p.billAdjustment);
  const total = subtotal + delivery + adjust;
  const deposit = Math.round(total * 0.25);
  const balanceMethod =
    p.balancePaymentMethod === "bank" ? "Bank transfer" : p.balancePaymentMethod === "cod" ? "Cash on delivery" : undefined;

  const showSplit = visibility === "full" && allPriced && !rejected;
  const depositIn = done || !!p.depositPaid;
  const paid = done ? total : showSplit && depositIn ? deposit : 0;

  const totals: InvoiceRow[] = [];
  if (savings > 0) {
    totals.push({ label: "Original price", value: rupees(subtotal + savings), style: "muted" });
    totals.push({ label: "Discount", value: `-${rupees(savings)}`, style: "discount" });
  }
  totals.push({ label: allPriced ? "Subtotal" : "Subtotal (priced items)", value: rupees(subtotal) });
  totals.push({ label: "Delivery charge", value: rupees(delivery) });
  const adj = adjustmentRow(p.billAdjustment);
  if (adj) totals.push(adj);
  totals.push({ label: allPriced ? "Total" : "Total so far", value: rupees(total), style: "total" });
  if (showSplit) {
    totals.push({ label: "Paid to date", value: rupees(paid), style: "muted" });
    totals.push({ label: "Balance due", value: rupees(Math.max(0, total - paid)), style: "strong" });
  }

  const payments: InvoicePaymentRow[] = showSplit
    ? [
        { label: "25% deposit", detail: "Bank transfer, confirms the order", value: rupees(deposit), state: depositIn ? "paid" : "due" },
        {
          label: "Balance",
          detail: balanceMethod ?? "Payment method not selected yet",
          value: rupees(total - deposit),
          state: done ? "paid" : "due",
        },
      ]
    : [];

  const footnotes: string[] = [];
  const unavailable = p.items.length - available.length;
  if (unavailable > 0) {
    footnotes.push(`${unavailable} unavailable item${unavailable === 1 ? " is" : "s are"} listed for reference and not charged.`);
  }
  if (!allPriced && !rejected) footnotes.push('Items marked "To be quoted" are priced once our team sources them.');
  if (visibility !== "full" && !rejected) {
    footnotes.push("A 25% deposit by bank transfer confirms the pre-order once we've confirmed availability. The balance is paid by your selected method.");
  }

  const a = p.shippingAddress;
  return {
    kindLabel: "Pre-order",
    reference: p.requestNumber,
    placedAt: new Date(p.createdAt),
    statusLabel: statusLabel(p.status),
    stamp: visibility === "none" ? { text: "ESTIMATE", tone: "neutral" } : stampFor(p.status, paid, showSplit ? total : 0),
    billTo: { name: p.customerName, email: p.customerEmail, phone: p.phoneNumber, extraEmails: p.extraEmails },
    deliverTo: a ? [a.line1 ?? "", [a.city, a.district].filter(Boolean).join(", ")].filter(Boolean) : undefined,
    details: [
      ...(p.origin ? [{ label: "Sourced from", value: p.origin }] : []),
      { label: "Deposit", value: "Bank transfer" },
      { label: "Balance", value: balanceMethod ?? "Not selected" },
      ...(p.estimatedAvailability ? [{ label: "Availability", value: p.estimatedAvailability }] : []),
      ...(p.estimatedDeliveryDate ? [{ label: "Est. delivery", value: fmtDay(p.estimatedDeliveryDate)! }] : []),
    ],
    lines: p.items.map((it) => {
      const excluded = it.availability === "unavailable";
      return {
        title: it.productName,
        subtitle: it.productBrand || undefined,
        note: excluded ? "Unavailable - not charged" : undefined,
        quantity: it.quantity,
        unitPrice: it.unitPrice ?? null,
        amount: it.unitPrice != null ? it.unitPrice * it.quantity : null,
        wasUnitPrice: it.comparePrice,
        excluded,
      };
    }),
    totals,
    payments,
    adjustmentNotice: adjust ? p.billAdjustment?.notice : undefined,
    customerNote: p.notes,
    footnotes,
    showBankDetails: true,
  };
}
