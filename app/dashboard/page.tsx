export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Plus, BarChart3, FileText, PencilRuler, TableProperties } from "lucide-react";
import type { Form } from "@/lib/types";

export default async function DashboardPage() {
  let user: { email?: string | null } | null = null;
  let forms: Array<Form & { responses?: { count: number }[] }> = [];

  if (process.env.NEXT_PHASE !== "phase-production-build") {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;

    const { data: formRows } = await supabase
      .from("forms")
      .select("*, responses(count)")
      .order("updated_at", { ascending: false });
    forms = (formRows || []) as Array<Form & { responses?: { count: number }[] }>;
  }

  return (
    <main className="container-page py-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-brand-600">Dashboard do criador</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Seus formulários</h1>
          <p className="mt-2 text-sm text-slate-600">Logado como {user?.email}</p>
        </div>
        <Link href="/forms/new" className="btn-primary">
          <Plus size={18} /> Novo formulário
        </Link>
      </div>

      {!forms.length ? (
        <div className="mt-10">
          <EmptyState title="Nenhum formulário criado" description="Crie seu primeiro formulário para começar a coletar respostas com segurança e analytics." />
        </div>
      ) : (
        <div className="mt-8 grid gap-5">
          {forms.map((form) => {
            const publicUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/f/${form.slug}`;
            return (
              <div key={form.id} className="card p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusBadge status={form.status} />
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-500"><TableProperties size={15} /> {form.responses?.[0]?.count ?? 0} respostas</span>
                    </div>
                    <h2 className="mt-4 truncate text-2xl font-black text-slate-950">{form.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{form.description || "Sem descrição."}</p>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Atualizado em {formatDateTime(form.updated_at)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <CopyLinkButton value={publicUrl} />
                    <Link href={`/forms/${form.id}/builder`} className="btn-secondary"><PencilRuler size={17} /> Builder</Link>
                    <Link href={`/forms/${form.id}/responses`} className="btn-secondary"><FileText size={17} /> Respostas</Link>
                    <Link href={`/forms/${form.id}/analytics`} className="btn-secondary"><BarChart3 size={17} /> Analytics</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
