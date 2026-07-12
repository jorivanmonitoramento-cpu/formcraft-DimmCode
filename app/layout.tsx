import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: "FormCraft DimmCode",
  description: "Construtor de formulários com autenticação, analytics, exportações e LGPD."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 text-slate-950 antialiased">
        <Header />
        {children}
      </body>
    </html>
  );
}
