import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Navegacao } from "@/components/Navegacao";
import { AvisoOffline } from "@/components/AvisoOffline";
import { SeloDemo } from "@/components/SeloDemo";
import "./globals.css";

// Archivo (guia Katuu): títulos em 800, texto em 400. Fonte variável: todos os pesos num arquivo.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Katuu", template: "%s · Katuu" },
  description: "Peixe agendado do Ver-o-Peso, em Belém. Pescar melhor. Vender antes. Perder menos.",
  appleWebApp: { capable: true, title: "Katuu", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f3f6f7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AvisoOffline />
        <SeloDemo />
        <div className="mx-auto min-h-dvh max-w-xl pb-28">{children}</div>
        <Navegacao />
      </body>
    </html>
  );
}
