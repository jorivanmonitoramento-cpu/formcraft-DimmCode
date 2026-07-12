"use client";

import { createLazyClient } from "@/lib/supabase/browser";
import type { FormStatus, FormWithBuilderData, QuestionType } from "@/lib/types";
import { formatDateTime, slugify } from "@/lib/utils";
import { ArrowLeft, Copy, Eye, GripVertical, ImageIcon, Layers3, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/status-badge";

const questionTypes: Array<{ value: QuestionType; label: string }> = [
  { value: "short_answer", label: "Resposta curta" },
  { value: "paragraph", label: "Parágrafo" },
  { value: "multiple_choice", label: "Múltipla escolha" },
  { value: "checkboxes", label: "Checkboxes" },
  { value: "dropdown", label: "Dropdown" }
];

export function BuilderClient({ initialData }: { initialData: FormWithBuilderData }) {
  const supabase = createLazyClient();
  const router = useRouter();
  const [form, setForm] = useState(initialData);
  const [activeSessionId, setActiveSessionId] = useState(initialData.sessions[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const activeSession = useMemo(() => form.sessions.find((session) => session.id === activeSessionId) ?? form.sessions[0], [form, activeSessionId]);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");
  const publicUrl = `${baseUrl}/f/${form.slug}`;

  async function saveForm() {
    setSaving(true);
    setMessage("");
    const { error } = await supabase
      .from("forms")
      .update({
        title: form.title,
        description: form.description,
        slug: slugify(form.slug),
        theme_text: form.theme_text,
        theme_image_url: form.theme_image_url,
        status: form.status,
        allow_one_response_per_user: form.allow_one_response_per_user,
        require_login_to_respond: form.allow_one_response_per_user ? true : form.require_login_to_respond,
        updated_at: new Date().toISOString()
      })
      .eq("id", form.id);

    setSaving(false);
    if (error) setMessage(`Erro: ${error.message}`);
    else setMessage("Formulário salvo com sucesso.");
  }

  async function updateStatus(status: FormStatus) {
    setForm((current) => ({ ...current, status }));
    await supabase.from("forms").update({ status, updated_at: new Date().toISOString() }).eq("id", form.id);
    router.refresh();
  }

  async function addSession() {
    const orderIndex = form.sessions.length + 1;
    const { data, error } = await supabase
      .from("form_sessions")
      .insert({ form_id: form.id, title: `Sessão ${orderIndex}`, description: "", order_index: orderIndex })
      .select("*")
      .single();

    if (!error && data) {
      setForm((current) => ({ ...current, sessions: [...current.sessions, { ...data, questions: [] }] }));
      setActiveSessionId(data.id);
    }
  }

  async function updateSession(sessionId: string, patch: Record<string, unknown>) {
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) => session.id === sessionId ? { ...session, ...patch } : session)
    }));
    await supabase.from("form_sessions").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", sessionId);
  }

  async function deleteSession(sessionId: string) {
    if (!confirm("Excluir esta sessão e todas as perguntas dela?")) return;
    await supabase.from("form_sessions").delete().eq("id", sessionId);
    setForm((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== sessionId) }));
    if (activeSessionId === sessionId) setActiveSessionId(form.sessions.find((s) => s.id !== sessionId)?.id ?? "");
  }

  async function addQuestion(type: QuestionType = "short_answer") {
    if (!activeSession) return;
    const orderIndex = activeSession.questions.length + 1;
    const { data, error } = await supabase
      .from("questions")
      .insert({ form_id: form.id, session_id: activeSession.id, type, text: "Nova pergunta", description: "", required: false, order_index: orderIndex })
      .select("*")
      .single();

    if (!error && data) {
      setForm((current) => ({
        ...current,
        sessions: current.sessions.map((session) => session.id === activeSession.id
          ? { ...session, questions: [...session.questions, { ...data, options: [] }] }
          : session)
      }));
    }
  }

  async function updateQuestion(questionId: string, patch: Record<string, unknown>) {
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) => ({
        ...session,
        questions: session.questions.map((question) => question.id === questionId ? { ...question, ...patch } : question)
      }))
    }));
    await supabase.from("questions").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", questionId);
  }

  async function deleteQuestion(questionId: string) {
    if (!confirm("Excluir esta pergunta?")) return;
    await supabase.from("questions").delete().eq("id", questionId);
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) => ({ ...session, questions: session.questions.filter((q) => q.id !== questionId) }))
    }));
  }

  async function addOption(questionId: string) {
    const question = form.sessions.flatMap((session) => session.questions).find((q) => q.id === questionId);
    const orderIndex = (question?.options.length ?? 0) + 1;
    const { data, error } = await supabase
      .from("question_options")
      .insert({ question_id: questionId, label: `Opção ${orderIndex}`, value: `opcao-${orderIndex}`, order_index: orderIndex })
      .select("*")
      .single();

    if (!error && data) {
      setForm((current) => ({
        ...current,
        sessions: current.sessions.map((session) => ({
          ...session,
          questions: session.questions.map((question) => question.id === questionId ? { ...question, options: [...question.options, data] } : question)
        }))
      }));
    }
  }

  async function updateOption(optionId: string, patch: Record<string, unknown>) {
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) => ({
        ...session,
        questions: session.questions.map((question) => ({
          ...question,
          options: question.options.map((option) => option.id === optionId ? { ...option, ...patch } : option)
        }))
      }))
    }));
    await supabase.from("question_options").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", optionId);
  }

  async function deleteOption(optionId: string) {
    await supabase.from("question_options").delete().eq("id", optionId);
    setForm((current) => ({
      ...current,
      sessions: current.sessions.map((session) => ({
        ...session,
        questions: session.questions.map((question) => ({ ...question, options: question.options.filter((o) => o.id !== optionId) }))
      }))
    }));
  }

  async function copyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setMessage("Link público copiado.");
  }

  return (
    <main className="container-page py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-700"><ArrowLeft size={16} /> Voltar</Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-black text-slate-950">Builder</h1>
            <StatusBadge status={form.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">Atualizado em {formatDateTime(form.updated_at)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={copyLink}><Copy size={17} /> Copiar link</button>
          <Link className="btn-secondary" href={`/f/${form.slug}`} target="_blank"><Eye size={17} /> Prévia</Link>
          <button className="btn-primary" onClick={saveForm} disabled={saving}><Save size={17} /> {saving ? "Salvando..." : "Salvar"}</button>
        </div>
      </div>

      {message && <div className="mb-5 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-bold text-brand-700">{message}</div>}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <aside className="space-y-5">
          <div className="card space-y-4 p-5">
            <h2 className="font-black text-slate-950">Configurações</h2>
            <div className="space-y-2">
              <label className="label">Título</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="label">Descrição</label>
              <textarea className="input min-h-24" value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="label">Slug público</label>
              <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="label">Texto de tema</label>
              <input className="input" value={form.theme_text || ""} onChange={(e) => setForm({ ...form, theme_text: e.target.value })} placeholder="Ex.: Sua opinião é importante" />
            </div>
            <div className="space-y-2">
              <label className="label">Imagem do tema URL</label>
              <div className="relative">
                <ImageIcon className="absolute left-4 top-3.5 text-slate-400" size={17} />
                <input className="input pl-11" value={form.theme_image_url || ""} onChange={(e) => setForm({ ...form, theme_image_url: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-sm font-bold text-slate-700">
              <input type="checkbox" checked={form.require_login_to_respond} disabled={form.allow_one_response_per_user} onChange={(e) => setForm({ ...form, require_login_to_respond: e.target.checked })} /> Exigir login para responder
            </label>
            <label className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-sm font-bold text-slate-700">
              <input type="checkbox" checked={form.allow_one_response_per_user} onChange={(e) => setForm({ ...form, allow_one_response_per_user: e.target.checked, require_login_to_respond: e.target.checked ? true : form.require_login_to_respond })} /> Uma resposta por usuário
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-secondary" onClick={() => updateStatus("draft")}>Rascunho</button>
              <button className="btn-secondary" onClick={() => updateStatus("published")}>Publicar</button>
              <button className="btn-secondary" onClick={() => updateStatus("closed")}>Fechar</button>
              <button className="btn-secondary" onClick={() => updateStatus("archived")}>Arquivar</button>
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-black text-slate-950">Sessões</h2>
              <button onClick={addSession} className="btn-secondary px-3 py-2"><Plus size={16} /></button>
            </div>
            <div className="space-y-2">
              {form.sessions.map((session) => (
                <button key={session.id} onClick={() => setActiveSessionId(session.id)} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-bold ${activeSession?.id === session.id ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-700"}`}>
                  <Layers3 size={16} /> {session.title}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="space-y-5">
          {!activeSession ? (
            <div className="card p-10 text-center">
              <h2 className="text-xl font-black">Nenhuma sessão criada</h2>
              <p className="mt-2 text-sm text-slate-600">Adicione uma sessão para começar.</p>
              <button onClick={addSession} className="btn-primary mt-5"><Plus size={18} /> Criar sessão</button>
            </div>
          ) : (
            <>
              <div className="card p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1 space-y-3">
                    <input className="input text-xl font-black" value={activeSession.title} onChange={(e) => updateSession(activeSession.id, { title: e.target.value })} />
                    <textarea className="input min-h-20" value={activeSession.description || ""} onChange={(e) => updateSession(activeSession.id, { description: e.target.value })} />
                  </div>
                  <button className="btn-danger" onClick={() => deleteSession(activeSession.id)}><Trash2 size={16} /></button>
                </div>
              </div>

              {activeSession.questions.map((question) => (
                <div key={question.id} className="card p-6">
                  <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
                    <GripVertical className="text-slate-300" size={20} />
                    <input className="input flex-1 font-bold" value={question.text} onChange={(e) => updateQuestion(question.id, { text: e.target.value })} />
                    <select className="input md:w-56" value={question.type} onChange={(e) => updateQuestion(question.id, { type: e.target.value })}>
                      {questionTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                    </select>
                    <button className="btn-danger" onClick={() => deleteQuestion(question.id)}><Trash2 size={16} /></button>
                  </div>
                  <textarea className="input min-h-16" value={question.description || ""} onChange={(e) => updateQuestion(question.id, { description: e.target.value })} placeholder="Descrição ou ajuda da pergunta" />
                  <label className="mt-4 flex items-center gap-3 text-sm font-bold text-slate-700">
                    <input type="checkbox" checked={question.required} onChange={(e) => updateQuestion(question.id, { required: e.target.checked })} /> Obrigatória
                  </label>

                  {["multiple_choice", "checkboxes", "dropdown"].includes(question.type) && (
                    <div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-700">Opções</h3>
                        <button className="btn-secondary px-3 py-2" onClick={() => addOption(question.id)}><Plus size={15} /> Opção</button>
                      </div>
                      {question.options.map((option) => (
                        <div key={option.id} className="flex gap-2">
                          <input className="input" value={option.label} onChange={(e) => updateOption(option.id, { label: e.target.value, value: slugify(e.target.value) })} />
                          <button className="btn-danger" onClick={() => deleteOption(option.id)}><Trash2 size={15} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap gap-2">
                {questionTypes.map((type) => (
                  <button key={type.value} onClick={() => addQuestion(type.value)} className="btn-secondary"><Plus size={17} /> {type.label}</button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
