"use client";

import { createClient } from "@/lib/supabase/browser";
import type { FormWithBuilderData, Question } from "@/lib/types";
import { siteUrl } from "@/lib/env";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";

export function PublicFormClient({ slug }: { slug: string }) {
  const [form, setForm] = useState<FormWithBuilderData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [blocked, setBlocked] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      setUser(auth.user);

      const response = await fetch(`/api/public/forms/${slug}`);
      const json = await response.json();
      if (!response.ok) {
        setBlocked(json.error || "Formulário indisponível.");
        setLoading(false);
        return;
      }

      setForm(json.form);
      setLoading(false);
    }

    load();
  }, [slug]);

  const session = form?.sessions[currentIndex];
  const progress = form?.sessions.length ? Math.round(((currentIndex + 1) / form.sessions.length) * 100) : 0;

  const requiredMissing = useMemo(() => {
    if (!session) return [] as Question[];
    return session.questions.filter((question) => {
      if (!question.required) return false;
      const value = answers[question.id];
      return value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
    });
  }, [session, answers]);

  async function login() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${siteUrl}/auth/callback?next=/f/${slug}` } });
  }

  function setAnswer(questionId: string, value: unknown) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
  }

  function next() {
    setError("");
    if (requiredMissing.length) {
      setError("Responda todas as perguntas obrigatórias antes de avançar.");
      return;
    }
    setCurrentIndex((index) => Math.min(index + 1, (form?.sessions.length ?? 1) - 1));
  }

  async function submit() {
    setError("");
    if (requiredMissing.length) {
      setError("Responda todas as perguntas obrigatórias antes de enviar.");
      return;
    }
    if (!consent) {
      setError("Você precisa aceitar o consentimento LGPD para enviar.");
      return;
    }

    const response = await fetch(`/api/public/forms/${slug}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, consent_accepted: consent })
    });

    const json = await response.json();
    if (!response.ok) {
      setError(json.error || "Não foi possível enviar sua resposta.");
      return;
    }
    setSubmitted(true);
  }

  if (loading) return <main className="container-page py-16"><div className="card h-80 animate-pulse" /></main>;

  if (blocked) {
    return (
      <main className="container-page flex min-h-[calc(100vh-80px)] items-center justify-center py-16">
        <div className="card max-w-xl p-8 text-center">
          <h1 className="text-2xl font-black text-slate-950">Formulário indisponível</h1>
          <p className="mt-3 text-slate-600">{blocked}</p>
        </div>
      </main>
    );
  }

  if (!form) return null;

  if ((form.require_login_to_respond || form.allow_one_response_per_user) && !user) {
    return (
      <main className="container-page flex min-h-[calc(100vh-80px)] items-center justify-center py-16">
        <div className="card max-w-xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-700"><LockKeyhole size={28} /></div>
          <h1 className="text-2xl font-black text-slate-950">Login necessário</h1>
          <p className="mt-3 text-slate-600">Este formulário exige autenticação com Google para responder ou controlar resposta única.</p>
          <button onClick={login} className="btn-primary mt-6">Entrar com Google</button>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="container-page flex min-h-[calc(100vh-80px)] items-center justify-center py-16">
        <div className="card max-w-xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-700"><CheckCircle2 size={30} /></div>
          <h1 className="text-2xl font-black text-slate-950">Resposta enviada</h1>
          <p className="mt-3 text-slate-600">Obrigado! Suas respostas foram registradas com sucesso.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <div className="card overflow-hidden">
          {form.theme_image_url && (
            <div className="relative h-56 w-full">
              <Image src={form.theme_image_url} alt="Imagem do formulário" fill unoptimized className="object-cover" />
            </div>
          )}
          <div className="p-6 sm:p-8">
            {form.theme_text && <p className="mb-3 text-sm font-black uppercase tracking-widest text-brand-600">{form.theme_text}</p>}
            <h1 className="text-3xl font-black text-slate-950">{form.title}</h1>
            {form.description && <p className="mt-3 leading-7 text-slate-600">{form.description}</p>}
            <div className="mt-6 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${progress}%` }} /></div>
            <p className="mt-2 text-xs font-bold text-slate-500">Sessão {currentIndex + 1} de {form.sessions.length}</p>
          </div>
        </div>

        {session && (
          <div className="card mt-6 p-6 sm:p-8">
            <h2 className="text-2xl font-black text-slate-950">{session.title}</h2>
            {session.description && <p className="mt-2 text-slate-600">{session.description}</p>}

            <div className="mt-8 space-y-6">
              {session.questions.map((question) => (
                <QuestionRenderer key={question.id} question={question} value={answers[question.id]} onChange={(value) => setAnswer(question.id, value)} />
              ))}
            </div>

            {currentIndex === form.sessions.length - 1 && (
              <label className="mt-8 flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                <input className="mt-1" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>
                  Declaro que li e concordo com o envio das minhas respostas. Estou ciente de que os dados serão acessados pelo criador deste formulário para a finalidade informada.
                </span>
              </label>
            )}

            {error && <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div>}

            <div className="mt-8 flex justify-between gap-3">
              <button className="btn-secondary" disabled={currentIndex === 0} onClick={() => setCurrentIndex((i) => Math.max(i - 1, 0))}><ArrowLeft size={17} /> Anterior</button>
              {currentIndex < form.sessions.length - 1 ? (
                <button className="btn-primary" onClick={next}>Próximo <ArrowRight size={17} /></button>
              ) : (
                <button className="btn-primary" onClick={submit}>Enviar <Send size={17} /></button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function QuestionRenderer({ question, value, onChange }: { question: FormWithBuilderData["sessions"][number]["questions"][number]; value: unknown; onChange: (value: unknown) => void }) {
  return (
    <div>
      <label className="text-base font-black text-slate-900">
        {question.text} {question.required && <span className="text-red-600">*</span>}
      </label>
      {question.description && <p className="mt-1 text-sm text-slate-500">{question.description}</p>}

      <div className="mt-3">
        {question.type === "short_answer" && <input className="input" value={(value as string) || ""} onChange={(e) => onChange(e.target.value)} />}
        {question.type === "paragraph" && <textarea className="input min-h-32" value={(value as string) || ""} onChange={(e) => onChange(e.target.value)} />}
        {question.type === "multiple_choice" && <div className="space-y-2">{question.options.map((option) => <label key={option.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3"><input type="radio" name={question.id} checked={value === option.label} onChange={() => onChange(option.label)} /> {option.label}</label>)}</div>}
        {question.type === "dropdown" && <select className="input" value={(value as string) || ""} onChange={(e) => onChange(e.target.value)}><option value="">Selecione...</option>{question.options.map((option) => <option key={option.id} value={option.label}>{option.label}</option>)}</select>}
        {question.type === "checkboxes" && <div className="space-y-2">{question.options.map((option) => {
          const current = Array.isArray(value) ? value as string[] : [];
          return <label key={option.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3"><input type="checkbox" checked={current.includes(option.label)} onChange={(e) => onChange(e.target.checked ? [...current, option.label] : current.filter((v) => v !== option.label))} /> {option.label}</label>;
        })}</div>}
      </div>
    </div>
  );
}
