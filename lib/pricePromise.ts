/**
 * "Chat with us for offers" — listed prices aren't always our best, because
 * offers and free gifts at the original store are passed on. Shared by the
 * home page section and the product page note.
 */
import { BANK_DETAILS } from "@/lib/bankDetails";

export const TEAM_WHATSAPP_DISPLAY = BANK_DETAILS.whatsappDisplay;

/** WhatsApp chat with the team, message started for the customer. */
export function offerChatHref(product?: { name: string; url?: string }): string {
  const text = product
    ? `Hi Seoul Aura! Could you share today's best price and any offers or free gifts for ${product.name}?${product.url ? `\n${product.url}` : ""}`
    : "Hi Seoul Aura! I'd like to know today's best price and any offers or free gifts for: ";
  return `${BANK_DETAILS.whatsappLink}?text=${encodeURIComponent(text)}`;
}
