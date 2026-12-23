/**
 * Regular orders in the Admin › Finance sales ledger. Server only. An order
 * counts as a sale once it reaches confirmed, fulfilled or done; the admin
 * records it from the Sales tab.
 */
import FinanceEntry from "@/models/FinanceEntry";
import Product from "@/models/Product";
import { ORDER_SALE_STATUSES, parseLedgerDate, roundMoney } from "@/lib/finance";

export interface SaleOrder {
  _id: { toString(): string };
  orderNumber: string;
  customerName: string;
  status: string;
  createdAt: Date;
  items?: Array<{ productId?: { toString(): string } | null; name: string; price: number; quantity: number }>;
  shippingFee?: number;
  total: number;
  paymentMethod?: string;
  paymentStatus?: string;
}

export interface SaleLine {
  brand?: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = { cod: "Cash on delivery", bank: "Bank transfer" };

/**
 * What the buyer is paying for: each item at its order price, without the
 * delivery fee (as with pre-orders). If the admin changed the bill, the lines
 * still add up to what the buyer owes for the goods: a reduction is spread
 * across the items, and an increase becomes its own "Bill adjustment" line.
 */
export function orderSaleLines(o: SaleOrder, brands: Map<string, string>): SaleLine[] {
  const lines: SaleLine[] = (o.items ?? []).map((it) => ({
    brand: it.productId ? brands.get(it.productId.toString()) : undefined,
    description: it.name,
    quantity: it.quantity,
    unitPrice: roundMoney(it.price),
  }));
  const itemsTotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const goodsTotal = roundMoney((o.total ?? itemsTotal) - (o.shippingFee ?? 0));
  const diff = roundMoney(goodsTotal - itemsTotal);
  if (diff > 0) {
    lines.push({ description: "Bill adjustment", quantity: 1, unitPrice: diff });
  } else if (diff < 0 && itemsTotal > 0 && goodsTotal >= 0) {
    const ratio = goodsTotal / itemsTotal;
    for (const l of lines) l.unitPrice = roundMoney(l.unitPrice * ratio);
  }
  return lines;
}

export async function brandsFor(orders: SaleOrder[]): Promise<Map<string, string>> {
  const ids = orders.flatMap((o) => (o.items ?? []).map((it) => it.productId?.toString()).filter(Boolean)) as string[];
  if (!ids.length) return new Map();
  const products = (await Product.find({ _id: { $in: ids } }).select("brand").lean()) as unknown as Array<{
    _id: { toString(): string };
    brand?: string;
  }>;
  return new Map(products.filter((p) => p.brand).map((p) => [p._id.toString(), p.brand as string]));
}

/** The order's placed date as a ledger day (Sri Lanka time), so it lands in the right month. */
function placedDay(o: SaleOrder): Date {
  const day = new Date(o.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
  return parseLedgerDate(day)!;
}

// Stops two requests recording the same order at once in this process.
const inFlight = new Set<string>();

/**
 * Adds the order's sale lines unless it already has some. Returns how many
 * lines were added (0 when it was already recorded or has nothing to record).
 */
export async function recordOrderSale(
  o: SaleOrder,
  { createdBy, date, brands }: { createdBy: string; date?: Date; brands?: Map<string, string> }
): Promise<number> {
  if (!ORDER_SALE_STATUSES.includes(o.status) || inFlight.has(o.orderNumber)) return 0;
  inFlight.add(o.orderNumber);
  try {
    if (await FinanceEntry.exists({ kind: "sale", reference: o.orderNumber })) return 0;
    const lines = orderSaleLines(o, brands ?? (await brandsFor([o])));
    if (!lines.length) return 0;
    const paid = o.status === "done" || o.paymentStatus === "paid";
    const saleDate = date ?? placedDay(o);
    await FinanceEntry.insertMany(
      lines.map((l) => ({
        kind: "sale",
        date: saleDate,
        description: l.description,
        brand: l.brand,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        amount: roundMoney(l.quantity * l.unitPrice),
        reference: o.orderNumber,
        customer: o.customerName,
        paymentStatus: paid ? "paid" : "pending",
        paymentMethod: o.paymentMethod ? PAYMENT_METHOD_LABELS[o.paymentMethod] ?? o.paymentMethod : undefined,
        deliveryFeeCharged: (o.shippingFee ?? 0) > 0,
        createdBy,
      }))
    );
    return lines.length;
  } finally {
    inFlight.delete(o.orderNumber);
  }
}
