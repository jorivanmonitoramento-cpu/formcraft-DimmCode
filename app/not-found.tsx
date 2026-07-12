import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-80px)] items-center justify-center py-16">
      <div className="card max-w-xl p-8 text-center">
        <h1 className="text-3xl font-black text-slate-950">Página não encontrada</h1>
        <p className="mt-3 text-slate-600">O conteúdo solicitado não existe ou você não tem permissão para acessá-lo.</p>
        <Link href="/dashboard" className="btn-primary mt-6">Voltar ao Dashboard</Link>
      </div>
    </main>
  );
}
