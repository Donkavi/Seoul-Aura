"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import ChatWidget from "@/components/chat/ChatWidget";
import WhatsAppFab from "./WhatsAppFab";
import { SeasonalThemeProvider } from "@/components/seasonal/SeasonalThemeProvider";
import SeasonalEffects from "@/components/seasonal/SeasonalEffects";

export default function PublicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <SeasonalThemeProvider>
      <Header />
      <CartDrawer />
      <main className="flex-1">{children}</main>
      <Footer />
      <ChatWidget />
      <WhatsAppFab />
      <SeasonalEffects />
    </SeasonalThemeProvider>
  );
}
