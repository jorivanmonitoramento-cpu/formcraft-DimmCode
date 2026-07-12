import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Form, FormSession, Question, QuestionOption } from "@/lib/types";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const admin = createAdminClient();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: form } = await admin.from("forms").select("*").eq("slug", slug).single<Form>();
  if (!form) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  if (form.status !== "published") return NextResponse.json({ error: "Este formulário não está disponível para respostas." }, { status: 403 });

  if (form.allow_one_response_per_user && user) {
    const { data: existing } = await admin.from("responses").select("id").eq("form_id", form.id).eq("user_id", user.id).maybeSingle();
    if (existing) return NextResponse.json({ error: "Você já respondeu este formulário." }, { status: 409 });
  }

  const [{ data: sessions }, { data: questions }, { data: options }] = await Promise.all([
    admin.from("form_sessions").select("*").eq("form_id", form.id).order("order_index"),
    admin.from("questions").select("*").eq("form_id", form.id).order("order_index"),
    admin.from("question_options").select("*").order("order_index")
  ]);

  const optionRows = (options || []) as QuestionOption[];
  const questionRows = ((questions || []) as Question[]).map((question) => ({
    ...question,
    options: optionRows.filter((option) => option.question_id === question.id)
  }));

  const fullForm = {
    ...form,
    sessions: ((sessions || []) as FormSession[]).map((session) => ({
      ...session,
      questions: questionRows.filter((question) => question.session_id === session.id)
    }))
  };

  return NextResponse.json({ form: fullForm });
}
