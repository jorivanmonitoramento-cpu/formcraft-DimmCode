export const dynamic = "force-dynamic";

import { createClient } from "@/lib/supabase/server";
import { BuilderClient } from "@/components/forms/builder-client";
import type { Form, FormSession, Question, QuestionOption } from "@/lib/types";
import { notFound } from "next/navigation";

export default async function BuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return <main className="container-page py-10"><div className="card p-6">Builder carregado em tempo de execução.</div></main>;
  }
  const supabase = await createClient();

  const [{ data: form }, { data: sessions }, { data: questions }, { data: options }] = await Promise.all([
    supabase.from("forms").select("*").eq("id", id).single(),
    supabase.from("form_sessions").select("*").eq("form_id", id).order("order_index"),
    supabase.from("questions").select("*").eq("form_id", id).order("order_index"),
    supabase.from("question_options").select("*").order("order_index")
  ]);

  if (!form) notFound();

  const optionRows = (options || []) as QuestionOption[];
  const questionRows = ((questions || []) as Question[]).map((question) => ({
    ...question,
    options: optionRows.filter((option) => option.question_id === question.id)
  }));

  const data = {
    ...(form as Form),
    sessions: ((sessions || []) as FormSession[]).map((session) => ({
      ...session,
      questions: questionRows.filter((question) => question.session_id === session.id)
    }))
  };

  return <BuilderClient initialData={data} />;
}
