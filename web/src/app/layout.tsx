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
    <html lang="pt-BR" className={`${archivo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Já escolheu "comprar" ou "pescador" nesta visita? Marca antes de pintar, para a
            tela de escolha (components/EscolhaPerfil) não piscar. Testes pulam a escolha
            com localStorage "katuu_pular_escolha". */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var d=document.documentElement,p=sessionStorage.getItem('katuu_perfil');if(p||localStorage.getItem('katuu_pular_escolha'))d.dataset.perfil=p||'comprador'}catch(e){document.documentElement.dataset.perfil='comprador'}",
          }}
        />
      </head>
      <body className="min-h-full font-sans">
        <AvisoOffline />
        <SeloDemo />
        <div className="mx-auto min-h-dvh max-w-xl pb-28">{children}</div>
        <Navegacao />
      </body>
    </html>
  );
}
