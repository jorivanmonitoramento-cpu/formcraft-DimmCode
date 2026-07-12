import Link from "next/link";
import { AuthButton } from "@/components/auth-button";
import { ClipboardList } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
      <div className="container-page flex h-20 items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <ClipboardList size={22} />
          </div>
          <div>
            <p className="text-lg font-black tracking-tight">FormCraft</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">DimmCode SaaS</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-bold text-slate-600 md:flex">
          <Link href="/dashboard" className="hover:text-brand-700">Dashboard</Link>
          <Link href="/#recursos" className="hover:text-brand-700">Recursos</Link>
          <Link href="/#lgpd" className="hover:text-brand-700">LGPD</Link>
        </nav>
        <AuthButton />
      </div>
    </header>
  );
}
