import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Manrope } from "next/font/google";
import { Navegacao } from "@/components/Navegacao";
import { AvisoOffline } from "@/components/AvisoOffline";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["700", "800"] });

export const metadata: Metadata = {
  title: { default: "CirFra", template: "%s · CirFra" },
  description: "Direto de quem produz. Excedente fresco de pescadores e agricultores da Amazônia, sem atravessador.",
  appleWebApp: { capable: true, title: "CirFra", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f2e6cf",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AvisoOffline />
        <div className="mx-auto min-h-dvh max-w-xl pb-28">{children}</div>
        <Navegacao />
      </body>
    </html>
  );
}
