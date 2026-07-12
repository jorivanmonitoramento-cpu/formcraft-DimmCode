"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-page flex min-h-[calc(100vh-80px)] items-center justify-center py-16">
      <div className="card max-w-xl p-8 text-center">
        <h1 className="text-3xl font-black text-slate-950">Algo deu errado</h1>
        <p className="mt-3 text-slate-600">{error.message || "Ocorreu um erro inesperado."}</p>
        <button onClick={reset} className="btn-primary mt-6">Tentar novamente</button>
      </div>
    </main>
  );
}
