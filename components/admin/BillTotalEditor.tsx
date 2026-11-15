"use client";

import { History, RotateCcw } from "lucide-react";
import { cn, formatPrice, relativeDate } from "@/lib/utils";
import type { BillAdjustment, BillAdjustmentChange } from "@/lib/billAdjustment";

/**
 * Lets an admin set a different bill total — a special discount, an extra
 * charge, a correction — with a notice that's emailed to the customer.
 * Controlled: the drawer owns `newTotal` / `notice` and sends them on save.
 */
export default function BillTotalEditor({
  baseTotal,
  adjustment,
  history,
  newTotal,
  notice,
  onChange,
  disabledReason,
}: {
  /** Items + delivery, before any adjustment. null when it can't be worked out yet. */
  baseTotal: number | null;
  adjustment?: BillAdjustment;
  history?: BillAdjustmentChange[];
  newTotal: string;
  notice: string;
  onChange: (next: { newTotal: string; notice: string }) => void;
  disabledReason?: string;
}) {
  const currentAdjust = adjustment?.amount ?? 0;
  const currentTotal = baseTotal != null ? baseTotal + currentAdjust : null;
  const parsed = newTotal.trim() === "" ? null : Number(newTotal);
  const valid = parsed != null && Number.isFinite(parsed) && parsed >= 0;
  const changed = valid && currentTotal != null && parsed !== currentTotal;
  const diff = changed && currentTotal != null ? parsed! - currentTotal : 0;

  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-rose-600 mb-3">Bill Total</h3>

      {baseTotal == null ? (
        <p className="text-xs text-ink-500 bg-ink-50 rounded-sm px-3 py-2.5">
          {disabledReason ?? "The bill can be changed once every item is priced."}
        </p>
      ) : (
        <>
          <div className="border border-ink-100 rounded-sm px-4 py-3 text-sm space-y-1.5 mb-3">
            <div className="flex justify-between text-ink-500">
              <span>Calculated bill (items + delivery)</span>
              <span>{formatPrice(baseTotal)}</span>
            </div>
            {currentAdjust !== 0 && (
              <>
                <div className={cn("flex justify-between font-medium", currentAdjust < 0 ? "text-green-700" : "text-gold-700")}>
                  <span>Current adjustment</span>
                  <span>
                    {currentAdjust < 0 ? "−" : "+"}
                    {formatPrice(Math.abs(currentAdjust))}
                  </span>
                </div>
                <p className="text-[11px] text-ink-500 italic">&quot;{adjustment?.notice}&quot;</p>
              </>
            )}
            <div className="flex justify-between font-semibold text-ink-900 pt-1.5 border-t border-ink-100">
              <span>Current total</span>
              <span>{formatPrice(currentTotal!)}</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-ink-700 font-semibold block mb-1.5">
                New total (LKR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={newTotal}
                onChange={(e) => onChange({ newTotal: e.target.value, notice })}
                placeholder={String(currentTotal)}
                className="input-field"
              />
              {changed && (
                <p className={cn("text-[11px] mt-1 font-medium", diff < 0 ? "text-green-700" : "text-gold-700")}>
                  {diff < 0 ? "−" : "+"}
                  {formatPrice(Math.abs(diff))} from the current total
                </p>
              )}
              {parsed != null && !valid && <p className="text-[11px] mt-1 text-rose-600">Enter a valid amount.</p>}
              {currentAdjust !== 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ newTotal: String(baseTotal), notice })}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-ink-500 hover:text-rose-600"
                >
                  <RotateCcw size={11} /> Back to calculated bill ({formatPrice(baseTotal)})
                </button>
              )}
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-ink-700 font-semibold block mb-1.5">
                Notice to customer {changed && <span className="text-rose-600">*</span>}
              </label>
              <textarea
                value={notice}
                onChange={(e) => onChange({ newTotal, notice: e.target.value })}
                rows={3}
                placeholder="e.g. Special loyalty discount — thank you for shopping with us!"
                className="input-field resize-none text-sm"
              />
            </div>
          </div>
          {changed && (
            <p className="text-[11px] text-ink-500 mt-2">
              On save the customer is emailed the old and new total with this notice. The notice also shows on their order.
            </p>
          )}
        </>
      )}

      {(history?.length ?? 0) > 0 && (
        <details className="mt-3">
          <summary className="text-[11px] text-ink-500 hover:text-ink-900 cursor-pointer inline-flex items-center gap-1 list-none">
            <History size={11} /> Bill changes ({history!.length})
          </summary>
          <ul className="mt-1.5 space-y-1.5 border-l-2 border-ink-100 pl-3">
            {[...history!].reverse().map((h, i) => (
              <li key={i} className="text-[11px] text-ink-600">
                <span className="text-ink-400 line-through">{formatPrice(h.previousTotal)}</span> →{" "}
                <strong className="text-ink-900">{formatPrice(h.newTotal)}</strong>
                <span className="text-ink-400"> · {relativeDate(String(h.changedAt))}</span>
                <span className="block text-ink-500 italic">&quot;{h.notice}&quot;</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
