"use client";

import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, Download, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ResponsePayload = {
  form: { id: string; title: string; slug: string };
  questions: { id: string; text: string; type: string }[];
  responses: Array<{
    id: string;
    respondent_name: string | null;
    respondent_email: string | null;
    submitted_at: string;
    answers: Array<{ question_id: string; value_text: string | null; value_json: unknown }>;
  }>;
};

export function ResponsesClient({ formId }: { formId: string }) {
  const [data, setData] = useState<ResponsePayload | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/forms/${formId}/responses`)
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "Erro ao buscar respostas.");
        setData(json);
      })
      .catch((err) => setError(err.message));
  }, [formId]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = search.toLowerCase();
    return data.responses.filter((response) => JSON.stringify(response).toLowerCase().includes(term));
  }, [data, search]);

  function exportUrl(format: "csv" | "json" | "xml" | "pdf") {
    window.open(`/api/exports/${formId}/${format}`, "_blank");
  }

  if (error) return <main className="container-page py-10"><div className="card p-6 text-red-700">{error}</div></main>;
  if (!data) return <main className="container-page py-10"><div className="card h-80 animate-pulse" /></main>;

  return (
    <main className="container-page py-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Dashboard</Link>
      <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-brand-600">Respostas</p>
          <h1 className="mt-2 text-3xl font-black text-slate-950">{data.form.title}</h1>
          <p className="mt-2 text-sm text-slate-600">Total: {data.responses.length} respostas</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["csv", "json", "xml", "pdf"] as const).map((format) => (
            <button key={format} onClick={() => exportUrl(format)} className="btn-secondary"><Download size={17} /> {format.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="card mt-6 p-5">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-slate-400" size={17} />
          <input className="input pl-11" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar por nome, e-mail ou resposta..." />
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {filtered.map((response, index) => (
          <details key={response.id} className="card overflow-hidden">
            <summary className="cursor-pointer list-none p-5">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-black text-slate-950">Resposta #{index + 1}</h2>
                  <p className="text-sm text-slate-500">{response.respondent_name || "Respondedor"} · {response.respondent_email || "sem e-mail"}</p>
                </div>
                <p className="text-sm font-bold text-slate-500">{formatDateTime(response.submitted_at)}</p>
              </div>
            </summary>
            <div className="border-t border-slate-100 p-5">
              <div className="grid gap-3">
                {data.questions.map((question) => {
                  const answer = response.answers.find((a) => a.question_id === question.id);
                  const value = answer?.value_json ? JSON.stringify(answer.value_json) : answer?.value_text || "—";
                  return (
                    <div key={question.id} className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-sm font-black text-slate-800">{question.text}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{value}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </details>
        ))}
      </div>
    </main>
  );
}
