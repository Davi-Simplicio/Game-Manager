import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KIFERRO — Gestão de Jogos e Presença",
  description:
    "Calendário de jogos, enquetes de presença, resultados, gols, assistências, comissão técnica e estatísticas por temporada.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-theme="corporate" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-base-200 text-base-content">
        {children}
      </body>
    </html>
  );
}
