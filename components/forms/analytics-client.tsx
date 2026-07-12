"use client";

import { formatDateTime } from "@/lib/utils";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type AnalyticsPayload = {
  form: { id: string; title: string; description: string | null; status: string };
  metrics: { total_responses: number; latest_submission: string | null; total_questions: number };
  questions: Array<{ id: string; text: string; type: string; options: { label: string }[]; answers: unknown[] }>;
};

export function AnalyticsClient({ formId }: { formId: string }) {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState("");
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/forms/${formId}/analytics`)
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "Erro ao buscar analytics.");
        setData(json);
      })
      .catch((err) => setError(err.message));
  }, [formId]);

  async function downloadPdf() {
    if (!reportRef.current || !data) return;
    const canvas = await html2canvas(reportRef.current, { scale: 2, backgroundColor: "#ffffff" });
    const imageData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;
    pdf.addImage(imageData, "PNG", 0, 0, width, height);
    pdf.save(`relatorio-${data.form.title.toLowerCase().replaceAll(" ", "-")}.pdf`);
  }

  if (error) return <main className="container-page py-10"><div className="card p-6 text-red-700">{error}</div></main>;
  if (!data) return <main className="container-page py-10"><div className="card h-80 animate-pulse" /></main>;

  return (
    <main className="container-page py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Dashboard</Link>
          <p className="mt-4 text-sm font-black uppercase tracking-widest text-brand-600">Analytics</p>
          <h1 className="mt-2 text-3xl font-black text-slate-950">{data.form.title}</h1>
        </div>
        <button onClick={downloadPdf} className="btn-primary"><Download size={17} /> Baixar relatório em PDF</button>
      </div>

      <div ref={reportRef} className="space-y-6 bg-slate-50 pb-6">
        <div className="grid gap-4 md:grid-cols-4">
          <MetricCard label="Total de respostas" value={String(data.metrics.total_responses)} />
          <MetricCard label="Última resposta" value={formatDateTime(data.metrics.latest_submission)} />
          <MetricCard label="Perguntas" value={String(data.metrics.total_questions)} />
          <MetricCard label="Status" value={data.form.status} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {data.questions.map((question) => <QuestionAnalytics key={question.id} question={question} />)}
        </div>
      </div>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function QuestionAnalytics({ question }: { question: AnalyticsPayload["questions"][number] }) {
  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const answer of question.answers) {
      if (Array.isArray(answer)) {
        for (const item of answer) counts.set(String(item), (counts.get(String(item)) || 0) + 1);
      } else if (answer !== null && answer !== undefined && answer !== "") {
        counts.set(String(answer), (counts.get(String(answer)) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [question.answers]);

  const isChoice = ["multiple_choice", "dropdown"].includes(question.type);
  const isCheckbox = question.type === "checkboxes";
  const isText = ["short_answer", "paragraph"].includes(question.type);

  return (
    <div className="card p-6">
      <h2 className="text-lg font-black text-slate-950">{question.text}</h2>
      <p className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-400">{question.type}</p>

      {(isChoice || isCheckbox) && chartData.length === 0 && <p className="mt-6 text-sm text-slate-500">Ainda sem dados suficientes.</p>}

      {isChoice && chartData.length > 0 && (
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" outerRadius={92} label>
                {chartData.map((_, index) => <Cell key={index} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {isCheckbox && chartData.length > 0 && (
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {isText && (
        <div className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-2">
          {question.answers.length === 0 ? <p className="text-sm text-slate-500">Sem respostas textuais.</p> : question.answers.map((answer, index) => (
            <div key={index} className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{String(answer || "—")}</div>
          ))}
        </div>
      )}
    </div>
  );
}
