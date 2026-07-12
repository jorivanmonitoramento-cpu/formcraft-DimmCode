import type { FormStatus } from "@/lib/types";

const labels: Record<FormStatus, string> = {
  draft: "Rascunho",
  published: "Publicado",
  closed: "Fechado",
  archived: "Arquivado"
};

const styles: Record<FormStatus, string> = {
  draft: "border-slate-200 bg-slate-50 text-slate-600",
  published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  closed: "border-amber-200 bg-amber-50 text-amber-700",
  archived: "border-zinc-200 bg-zinc-100 text-zinc-600"
};

export function StatusBadge({ status }: { status: FormStatus }) {
  return <span className={`rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wide ${styles[status]}`}>{labels[status]}</span>;
}
