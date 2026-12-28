import { BadgePercent, Gift, MessageCircle, Tag } from "lucide-react";
import { offerChatHref, TEAM_WHATSAPP_DISPLAY } from "@/lib/pricePromise";

const points = [
  {
    icon: BadgePercent,
    title: "Brand offers, passed on",
    text: "When the original store runs a deal or bundle, it applies to your order too.",
  },
  {
    icon: Gift,
    title: "Free gifts included",
    text: "Free items and samples that come with a product at its source come with yours.",
  },
  {
    icon: Tag,
    title: "Often better than listed",
    text: "Prices at the source change often. Ask us for today's price before you decide.",
  },
];

/**
 * Home page notice: listed prices aren't always the best we can do, because
 * source-store offers and free gifts are passed on. Nudges shoppers to chat
 * with the team instead of comparing listed prices alone.
 */
export default function PricePromise() {
  return (
    <section className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="relative overflow-hidden rounded-sm border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-rose-50/60 px-6 py-10 lg:px-14 lg:py-12">
          <div className="absolute -top-24 -right-16 w-72 h-72 bg-rose-200/30 rounded-full blur-3xl pointer-events-none" />

          <div className="relative grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 items-center">
            <div className="space-y-5">
              <p className="text-[10px] font-semibold tracking-[0.3em] uppercase text-rose-600">
                Before you compare prices
              </p>
              <h2 className="font-display text-3xl lg:text-5xl text-ink-900 leading-[1.1]">
                The price you see isn&apos;t always
                <span className="block italic text-rose-600">the best we can offer.</span>
              </h2>
              <p className="text-sm lg:text-base text-ink-600 leading-relaxed max-w-lg">
                Korean brands often run their own promotions, from bundle deals to free gifts with
                purchase. Whatever is on offer at the original store applies to your order with us
                too. So don&apos;t decide on the listed price alone: send us a message and our team
                will share today&apos;s best price and every offer that comes with it.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={offerChatHref()}
                  target="_blank"
                  rel="noopener"
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <MessageCircle size={16} />
                  Chat with our team
                </a>
                <span className="text-xs text-ink-500">On WhatsApp · {TEAM_WHATSAPP_DISPLAY}</span>
              </div>
            </div>

            <ul className="space-y-3">
              {points.map((p) => (
                <li
                  key={p.title}
                  className="flex gap-4 items-start bg-white/80 backdrop-blur border border-rose-100 rounded-sm px-5 py-4"
                >
                  <span className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center flex-shrink-0">
                    <p.icon size={18} className="text-rose-600" strokeWidth={1.6} />
                  </span>
                  <div>
                    <h3 className="font-display text-lg text-ink-900 leading-tight">{p.title}</h3>
                    <p className="text-xs text-ink-500 leading-relaxed mt-1">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
