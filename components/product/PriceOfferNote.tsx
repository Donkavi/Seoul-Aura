"use client";

import { useEffect, useState } from "react";
import { Gift, MessageCircle } from "lucide-react";
import { offerChatHref } from "@/lib/pricePromise";

/**
 * Under the price on a product page: offers and free gifts at the original
 * store apply here too, and the listed price may not be today's best — so
 * chat with the team before deciding. The message names this product.
 */
export default function PriceOfferNote({ productName }: { productName: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => setUrl(window.location.href.split("#")[0]), []);

  return (
    <div className="mt-4 rounded-sm border border-rose-100 bg-gradient-to-br from-rose-50 to-white px-4 py-3.5">
      <div className="flex gap-3">
        <span className="relative w-9 h-9 flex-shrink-0" aria-hidden>
          {/* Soft ring that ripples out as the gift wiggles; both rest most of the time */}
          <span className="absolute inset-0 rounded-full bg-rose-300 opacity-0 gift-ring" />
          <span className="relative w-9 h-9 rounded-full bg-white border border-rose-200 shadow-sm flex items-center justify-center">
            <Gift size={17} className="text-rose-600 gift-wiggle" strokeWidth={1.8} />
          </span>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-900">Ask us for today&apos;s best price</p>
          <p className="text-xs text-ink-600 leading-relaxed mt-0.5">
            Offers and free gifts running at the original store apply to your order too, and the
            price often changes. Chat with our team before you decide.
          </p>
          <a
            href={offerChatHref({ name: productName, url })}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 mt-2"
          >
            <MessageCircle size={13} /> Chat with our team on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
