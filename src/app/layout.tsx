import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Liga Proteção | Motor de cotações",
  description: "Cálculo de propostas de proteção veicular.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
