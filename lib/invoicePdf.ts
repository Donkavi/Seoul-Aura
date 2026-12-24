import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb, type RGB } from "pdf-lib";
import { BANK_DETAILS } from "@/lib/bankDetails";

/**
 * A Seoul Aura invoice as a PDF: letterhead with both logos, who it's for,
 * every line, the totals, what's paid and what's due, and where to pay.
 * Orders and pre-orders are mapped onto `InvoiceData` (lib/invoices.ts) so
 * both print the same way.
 */

export interface InvoiceLine {
  title: string;
  /** Brand, shown small above the name */
  subtitle?: string;
  /** e.g. "Unavailable · not charged", "Price revised from Rs. 6,000" */
  note?: string;
  quantity: number;
  /** null while the item is still to be quoted */
  unitPrice: number | null;
  amount: number | null;
  /** Struck-through compare-at unit price */
  wasUnitPrice?: number;
  excluded?: boolean;
}

export interface InvoiceRow {
  label: string;
  value: string;
  style?: "normal" | "muted" | "discount" | "strong" | "total";
}

export interface InvoicePaymentRow {
  label: string;
  detail?: string;
  value: string;
  state?: "paid" | "due" | "none";
}

export interface InvoiceData {
  /** "Order" or "Pre-order" */
  kindLabel: string;
  reference: string;
  placedAt: Date;
  statusLabel: string;
  /** Stamp in the corner: PAID, PARTLY PAID, PAYMENT DUE, … */
  stamp?: { text: string; tone: "paid" | "due" | "neutral" };
  billTo: { name: string; email: string; phone?: string; extraEmails?: string[] };
  deliverTo?: string[];
  details: { label: string; value: string }[];
  lines: InvoiceLine[];
  totals: InvoiceRow[];
  payments: InvoicePaymentRow[];
  /** Bill adjustment notice the customer was given */
  adjustmentNotice?: string;
  customerNote?: string;
  footnotes: string[];
  /** Only show bank details when something is (or will be) paid by transfer */
  showBankDetails: boolean;
}

export interface StoreContact {
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
}

// ─── Look ────────────────────────────────────────────────────────────────────
const A4 = { w: 595.28, h: 841.89 };
const M = 44; // page margin
const CONTENT_W = A4.w - M * 2;
const INK = rgb(0.11, 0.098, 0.09); // #1c1917
const INK_SOFT = rgb(0.34, 0.33, 0.31);
const MUTED = rgb(0.47, 0.44, 0.42); // #78716c
const FAINT = rgb(0.66, 0.64, 0.62);
const LINE = rgb(0.93, 0.9, 0.89);
const ROSE = rgb(0.882, 0.114, 0.282); // #e11d48
const ROSE_TINT = rgb(0.996, 0.957, 0.957);
const GOLD = rgb(0.71, 0.33, 0.04);
const GREEN = rgb(0.08, 0.5, 0.24);
const GREEN_TINT = rgb(0.93, 0.98, 0.94);

type Fonts = { regular: PDFFont; bold: PDFFont; serif: PDFFont; serifItalic: PDFFont; mono: PDFFont };

// ─── Text helpers ────────────────────────────────────────────────────────────
const REPLACEMENTS: Record<string, string> = {
  "\u2212": "-", // minus
  "\u2192": "->",
  "\u2713": "",
  "\u2714": "",
  "\u00a0": " ",
  "\u202f": " ",
};

/** Standard PDF fonts only cover Latin-1-ish text; swap or drop the rest. */
function makeSafe(font: PDFFont) {
  const supported = new Set(font.getCharacterSet());
  return (text: string) =>
    Array.from(text.normalize("NFC"))
      .map((ch) => {
        if (ch in REPLACEMENTS) return REPLACEMENTS[ch];
        if (ch === "\n" || ch === "\t") return " ";
        return supported.has(ch.codePointAt(0)!) ? ch : "?";
      })
      .join("")
      .replace(/\?{2,}/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      // A single word wider than the column is split by characters
      let piece = word;
      while (font.widthOfTextAtSize(piece, size) > width) {
        let cut = piece.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(piece.slice(0, cut), size) > width) cut--;
        out.push(piece.slice(0, cut));
        piece = piece.slice(cut);
      }
      line = piece;
    }
    if (line) out.push(line);
  }
  return out.length ? out : [""];
}

export function rupees(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}Rs. ${Math.abs(Math.round(amount * 100) / 100).toLocaleString("en-LK")}`;
}

// ─── Logos ───────────────────────────────────────────────────────────────────
async function loadAsset(file: string, origin?: string): Promise<Uint8Array | null> {
  try {
    return await readFile(path.join(process.cwd(), "public", file));
  } catch {
    // Serverless bundles don't always ship /public — fetch it from the site
    if (!origin) return null;
    try {
      const res = await fetch(`${origin}/${file}`);
      return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }
}

// ─── Builder ─────────────────────────────────────────────────────────────────
export async function buildInvoicePdf(
  data: InvoiceData,
  opts: { contact?: StoreContact; origin?: string } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Seoul Aura ${data.kindLabel} Invoice ${data.reference}`);
  doc.setAuthor("Seoul Aura");
  doc.setCreator("seoulaura.lk");
  doc.setCreationDate(new Date());

  const fonts: Fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
    mono: await doc.embedFont(StandardFonts.Courier),
  };
  const safe = makeSafe(fonts.regular);

  const [wordmarkBytes, markBytes] = await Promise.all([
    loadAsset("logo/invoice-wordmark.png", opts.origin),
    loadAsset("logo/invoice-mark.png", opts.origin),
  ]);
  const wordmark: PDFImage | null = wordmarkBytes ? await doc.embedPng(wordmarkBytes) : null;
  const mark: PDFImage | null = markBytes ? await doc.embedPng(markBytes) : null;

  let page!: PDFPage;
  let y = 0;
  const pages: PDFPage[] = [];

  const text = (
    s: string,
    x: number,
    yy: number,
    o: { font?: PDFFont; size?: number; color?: RGB; align?: "left" | "right" | "center"; width?: number } = {}
  ) => {
    const font = o.font ?? fonts.regular;
    const size = o.size ?? 9;
    const str = safe(s);
    let dx = x;
    if (o.align === "right") dx = x - font.widthOfTextAtSize(str, size);
    if (o.align === "center") dx = x - font.widthOfTextAtSize(str, size) / 2;
    page.drawText(str, { x: dx, y: yy, font, size, color: o.color ?? INK });
  };

  const hr = (yy: number, x1 = M, x2 = A4.w - M, color = LINE, thickness = 0.75) =>
    page.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness, color });

  const label = (s: string, x: number, yy: number, color = ROSE) =>
    text(s.toUpperCase(), x, yy, { font: fonts.bold, size: 7, color });

  // ── Letterhead (full on page 1, slim on the rest) ──
  const letterhead = (first: boolean) => {
    page.drawRectangle({ x: 0, y: A4.h - 6, width: A4.w, height: 6, color: ROSE });

    if (!first) {
      if (mark) {
        const h = 20;
        page.drawImage(mark, { x: M, y: A4.h - 40, width: (mark.width / mark.height) * h, height: h });
      }
      text(`${data.kindLabel} invoice ${data.reference} (continued)`, A4.w - M, A4.h - 32, {
        align: "right",
        size: 8,
        color: MUTED,
      });
      hr(A4.h - 50);
      y = A4.h - 70;
      return;
    }

    const top = A4.h - 26;
    let x = M;
    if (mark) {
      const h = 40;
      const w = (mark.width / mark.height) * h;
      page.drawImage(mark, { x, y: top - h - 4, width: w, height: h });
      x += w + 12;
      page.drawLine({ start: { x: x - 6, y: top - 6 }, end: { x: x - 6, y: top - 46 }, thickness: 0.75, color: LINE });
    }
    if (wordmark) {
      const h = 52;
      page.drawImage(wordmark, { x, y: top - h, width: (wordmark.width / wordmark.height) * h, height: h });
    } else {
      text("Seoul Aura", x, top - 34, { font: fonts.serifItalic, size: 26 });
    }

    // Store contact, right-aligned
    const c = opts.contact ?? {};
    const contactLines = [
      "seoulaura.lk",
      c.email,
      c.phone ? `Tel ${c.phone}` : undefined,
      `WhatsApp ${c.whatsapp || BANK_DETAILS.whatsappDisplay}`,
      ...(c.address ? wrap(safe(c.address), fonts.regular, 8, 180) : []),
    ].filter(Boolean) as string[];
    let cy = top - 8;
    text("SEOUL AURA", A4.w - M, cy, { font: fonts.bold, size: 9, align: "right" });
    cy -= 11;
    text("Korean Beauty, Sri Lanka", A4.w - M, cy, { font: fonts.serifItalic, size: 9, color: MUTED, align: "right" });
    for (const l of contactLines) {
      cy -= 11;
      text(l, A4.w - M, cy, { size: 8, color: INK_SOFT, align: "right" });
    }

    y = Math.min(top - 64, cy - 12);
    hr(y, M, A4.w - M, ROSE, 1);
    y -= 34;
  };

  const newPage = (first = false) => {
    page = doc.addPage([A4.w, A4.h]);
    pages.push(page);
    letterhead(first);
  };

  /** Room for `h` more points before the footer, or start a new page */
  const ensure = (h: number) => {
    if (y - h < 70) newPage();
  };

  newPage(true);

  // ── Title + invoice facts ──
  text("Invoice", M, y, { font: fonts.serif, size: 30 });
  text(`${data.kindLabel} ${data.reference}`, M, y - 18, { font: fonts.mono, size: 10, color: MUTED });

  if (data.stamp) {
    const tone = data.stamp.tone;
    const color = tone === "paid" ? GREEN : tone === "due" ? ROSE : MUTED;
    const size = 9;
    const w = fonts.bold.widthOfTextAtSize(data.stamp.text, size) + 18;
    const sx = M + fonts.serif.widthOfTextAtSize("Invoice", 30) + 14;
    page.drawRectangle({
      x: sx,
      y: y + 2,
      width: w,
      height: 18,
      borderColor: color,
      borderWidth: 1.2,
      color: tone === "paid" ? GREEN_TINT : tone === "due" ? ROSE_TINT : undefined,
    });
    text(data.stamp.text, sx + w / 2, y + 8, { font: fonts.bold, size, color, align: "center" });
  }

  const fmtDate = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Colombo" });
  const facts: [string, string][] = [
    ["Invoice no.", `INV-${data.reference}`],
    ["Issued", fmtDate(new Date())],
    [`${data.kindLabel} placed`, fmtDate(data.placedAt)],
    ["Status", data.statusLabel],
  ];
  let fy = y + 14;
  const valueW = Math.max(...facts.map(([, v]) => fonts.bold.widthOfTextAtSize(safe(v), 8.5)));
  for (const [k, v] of facts) {
    text(k, A4.w - M - valueW - 14, fy, { size: 8, color: MUTED, align: "right" });
    text(v, A4.w - M, fy, { font: fonts.bold, size: 8.5, align: "right" });
    fy -= 13;
  }
  y = Math.min(y - 40, fy - 10);

  // ── Bill to / Deliver to / Details ──
  const colW = (CONTENT_W - 24) / 3;
  const cols: { title: string; lines: { s: string; font?: PDFFont; color?: RGB }[] }[] = [
    {
      title: "Billed to",
      lines: [
        { s: data.billTo.name, font: fonts.bold },
        { s: data.billTo.email },
        ...(data.billTo.phone ? [{ s: data.billTo.phone }] : []),
        ...(data.billTo.extraEmails?.length
          ? [{ s: `Copies: ${data.billTo.extraEmails.join(", ")}`, color: MUTED }]
          : []),
      ],
    },
    {
      title: "Deliver to",
      lines: data.deliverTo?.length ? data.deliverTo.map((s) => ({ s })) : [{ s: "Not provided", color: FAINT }],
    },
    {
      title: `${data.kindLabel} details`,
      lines: data.details.map((d) => ({ s: `${d.label}: ${d.value}` })),
    },
  ];
  let lowest = y;
  cols.forEach((col, i) => {
    const x = M + i * (colW + 12);
    label(col.title, x, y);
    let ly = y - 14;
    for (const l of col.lines) {
      const font = l.font ?? fonts.regular;
      for (const w of wrap(safe(l.s), font, 8.5, colW)) {
        text(w, x, ly, { font, size: 8.5, color: l.color ?? INK_SOFT });
        ly -= 11.5;
      }
    }
    lowest = Math.min(lowest, ly);
  });
  y = lowest - 16;

  // ── Items table ──
  const colQty = M + CONTENT_W * 0.6;
  const colUnit = M + CONTENT_W * 0.8;
  const colAmt = A4.w - M;
  const itemW = CONTENT_W * 0.55 - 10;

  const tableHeader = () => {
    page.drawRectangle({ x: M, y: y - 6, width: CONTENT_W, height: 20, color: ROSE_TINT });
    label("Item", M + 8, y + 1, INK_SOFT);
    label("Qty", colQty, y + 1, INK_SOFT);
    text("UNIT PRICE", colUnit, y + 1, { font: fonts.bold, size: 7, color: INK_SOFT, align: "right" });
    text("AMOUNT", colAmt - 8, y + 1, { font: fonts.bold, size: 7, color: INK_SOFT, align: "right" });
    y -= 24;
  };
  ensure(60);
  tableHeader();

  data.lines.forEach((line, idx) => {
    const titleLines = wrap(safe(line.title), fonts.bold, 9, itemW);
    const noteLines = line.note ? wrap(safe(line.note), fonts.regular, 7.5, itemW) : [];
    const h = (line.subtitle ? 10 : 0) + titleLines.length * 11.5 + noteLines.length * 10 + 10;
    if (y - h < 70) {
      newPage();
      tableHeader();
    }
    const rowTop = y;
    let ly = y;
    if (line.subtitle) {
      text(line.subtitle.toUpperCase(), M + 8, ly, { font: fonts.bold, size: 6.5, color: ROSE });
      ly -= 10;
    }
    const color = line.excluded ? FAINT : INK;
    for (const t of titleLines) {
      text(t, M + 8, ly, { font: fonts.bold, size: 9, color });
      ly -= 11.5;
    }
    for (const n of noteLines) {
      text(n, M + 8, ly + 1, { size: 7.5, color: line.excluded ? ROSE : MUTED });
      ly -= 10;
    }
    const numY = rowTop - (line.subtitle ? 10 : 0);
    text(String(line.quantity), colQty + 6, numY, { size: 9, color, align: "center" });
    if (line.unitPrice != null) {
      text(rupees(line.unitPrice), colUnit, numY, { size: 9, color, align: "right" });
      if (line.wasUnitPrice && line.wasUnitPrice > line.unitPrice) {
        const was = rupees(line.wasUnitPrice);
        text(was, colUnit, numY - 10, { size: 7.5, color: FAINT, align: "right" });
        const w = fonts.regular.widthOfTextAtSize(was, 7.5);
        page.drawLine({ start: { x: colUnit - w, y: numY - 7.5 }, end: { x: colUnit, y: numY - 7.5 }, thickness: 0.6, color: FAINT });
      }
    } else {
      text("To be quoted", colUnit, numY, { font: fonts.serifItalic, size: 9, color: MUTED, align: "right" });
    }
    if (line.excluded) {
      text("Not charged", colAmt - 8, numY, { font: fonts.serifItalic, size: 9, color: FAINT, align: "right" });
    } else if (line.amount != null) {
      text(rupees(line.amount), colAmt - 8, numY, { font: fonts.bold, size: 9, align: "right" });
    } else {
      text("-", colAmt - 8, numY, { size: 9, color: MUTED, align: "right" });
    }
    const showsWas = line.unitPrice != null && !!line.wasUnitPrice && line.wasUnitPrice > line.unitPrice;
    // Divider sits just under the lowest thing drawn in the row
    const rowBottom = Math.min(ly + 5, showsWas ? numY - 15 : numY - 5);
    if (idx < data.lines.length - 1) hr(rowBottom, M + 8, A4.w - M - 8);
    else hr(rowBottom, M, A4.w - M, LINE, 1);
    y = rowBottom - 14;
  });
  y -= 6;

  // ── Totals (right) ──
  const totW = 230;
  const totX = A4.w - M - totW;
  ensure(data.totals.length * 16 + 20);
  for (const row of data.totals) {
    const style = row.style ?? "normal";
    if (style === "total") {
      y -= 4;
      page.drawRectangle({ x: totX, y: y - 8, width: totW, height: 24, color: ROSE_TINT });
      page.drawLine({ start: { x: totX, y: y + 16 }, end: { x: totX + totW, y: y + 16 }, thickness: 1.2, color: ROSE });
      text(row.label, totX + 10, y, { font: fonts.bold, size: 10.5 });
      text(row.value, totX + totW - 10, y, { font: fonts.bold, size: 12, color: ROSE, align: "right" });
      y -= 26;
      continue;
    }
    const color = style === "discount" ? GOLD : style === "muted" ? MUTED : style === "strong" ? INK : INK_SOFT;
    const font = style === "strong" ? fonts.bold : fonts.regular;
    text(row.label, totX + 10, y, { font, size: 9, color });
    text(row.value, totX + totW - 10, y, { font, size: 9, color, align: "right" });
    y -= 15;
  }

  if (data.adjustmentNotice) {
    const lines = wrap(safe(`Bill adjustment: ${data.adjustmentNotice}`), fonts.serifItalic, 8.5, totW - 20);
    ensure(lines.length * 11 + 6);
    for (const l of lines) {
      text(l, totX + 10, y, { font: fonts.serifItalic, size: 8.5, color: MUTED });
      y -= 11;
    }
  }
  y -= 14;

  // ── Payment summary + bank details, side by side ──
  const boxW = (CONTENT_W - 16) / 2;
  const payH = 30 + data.payments.length * 26;
  const bankRows: [string, string, boolean][] = [
    ["Account name", BANK_DETAILS.accountName, false],
    ["Bank", BANK_DETAILS.bank, false],
    ["Account no.", BANK_DETAILS.accountNumber, true],
    ["Reference", data.reference, true],
  ];
  const bankHint = wrap(
    safe(`Please use ${data.reference} as the reference and send the slip via WhatsApp to ${BANK_DETAILS.whatsappDisplay}.`),
    fonts.regular,
    7.5,
    boxW - 24
  );
  const bankH = 30 + bankRows.length * 14 + bankHint.length * 10 + 12;
  const boxH = Math.max(data.payments.length ? payH : 0, data.showBankDetails ? bankH : 0);

  if (boxH > 0) {
    ensure(boxH + 10);
    const top = y + 10;

    if (data.payments.length) {
      page.drawRectangle({ x: M, y: top - boxH, width: boxW, height: boxH, borderColor: LINE, borderWidth: 0.8 });
      label("Payment summary", M + 12, top - 16);
      let py = top - 34;
      for (const p of data.payments) {
        text(p.label, M + 12, py, { font: fonts.bold, size: 8.5 });
        if (p.detail) text(p.detail, M + 12, py - 10, { size: 7.5, color: MUTED });
        text(p.value, M + boxW - 12, py, { font: fonts.bold, size: 9, align: "right" });
        if (p.state && p.state !== "none") {
          const paid = p.state === "paid";
          text(paid ? "PAID" : "DUE", M + boxW - 12, py - 10, {
            font: fonts.bold,
            size: 6.5,
            color: paid ? GREEN : ROSE,
            align: "right",
          });
        }
        py -= 26;
      }
    }

    if (data.showBankDetails) {
      const bx = data.payments.length ? M + boxW + 16 : M;
      page.drawRectangle({ x: bx, y: top - boxH, width: boxW, height: boxH, color: rgb(0.98, 0.976, 0.973), borderColor: LINE, borderWidth: 0.8 });
      label("Pay Seoul Aura by bank transfer", bx + 12, top - 16);
      let by = top - 34;
      for (const [k, v, mono] of bankRows) {
        text(k, bx + 12, by, { size: 8, color: MUTED });
        const vLines = wrap(safe(v), mono ? fonts.mono : fonts.bold, mono ? 9 : 8.5, boxW - 100);
        text(vLines[0], bx + 84, by, { font: mono ? fonts.mono : fonts.bold, size: mono ? 9 : 8.5 });
        if (vLines[1]) {
          by -= 10;
          text(vLines.slice(1).join(" "), bx + 84, by, { font: fonts.bold, size: 8.5 });
        }
        by -= 14;
      }
      by -= 2;
      for (const h of bankHint) {
        text(h, bx + 12, by, { size: 7.5, color: INK_SOFT });
        by -= 10;
      }
    }
    y = top - boxH - 20;
  }

  // ── Customer note ──
  if (data.customerNote) {
    const lines = wrap(safe(data.customerNote), fonts.regular, 8.5, CONTENT_W);
    ensure(lines.length * 11 + 20);
    label("Customer note", M, y);
    y -= 13;
    for (const l of lines) {
      text(l, M, y, { size: 8.5, color: INK_SOFT });
      y -= 11;
    }
    y -= 10;
  }

  // ── Footnotes ──
  for (const f of data.footnotes) {
    const lines = wrap(safe(`* ${f}`), fonts.regular, 7.5, CONTENT_W);
    ensure(lines.length * 10);
    for (const l of lines) {
      text(l, M, y, { size: 7.5, color: MUTED });
      y -= 10;
    }
  }

  // ── Footer on every page ──
  pages.forEach((p, i) => {
    page = p;
    hr(52, M, A4.w - M);
    text("Thank you for shopping with Seoul Aura", M, 38, { font: fonts.serifItalic, size: 10, color: ROSE });
    text("This invoice was generated electronically and needs no signature.", M, 26, { size: 7, color: FAINT });
    text(`Page ${i + 1} of ${pages.length}`, A4.w - M, 38, { size: 7.5, color: MUTED, align: "right" });
    text("seoulaura.lk", A4.w - M, 26, { size: 7.5, color: MUTED, align: "right" });
  });

  return doc.save();
}
