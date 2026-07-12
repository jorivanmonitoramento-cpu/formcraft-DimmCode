import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type AnalyticsQuestion = {
  id: string;
  text: string;
  type: string;
  question_options?: Array<{ label: string }> | null;
};

type AnalyticsAnswer = {
  question_id: string;
  value_text: string | null;
  value_json: unknown;
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { data: form } = await admin.from("forms").select("id,title,description,status,creator_id").eq("id", id).single();
  if (!form) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  if (form.creator_id !== user.id) return NextResponse.json({ error: "Sem permissão." }, { status: 403 });

  const [{ data: questions }, { data: responses }, { data: answers }, { count: responseCount }] = await Promise.all([
    admin.from("questions").select("id,text,type,question_options(label)").eq("form_id", id).order("order_index"),
    admin.from("responses").select("id,submitted_at").eq("form_id", id).order("submitted_at", { ascending: false }),
    admin.from("answers").select("question_id,value_text,value_json,responses!inner(form_id)").eq("responses.form_id", id),
    admin.from("responses").select("*", { count: "exact", head: true }).eq("form_id", id)
  ]);

  const questionRows = (questions || []) as AnalyticsQuestion[];
  const answerRows = (answers || []) as AnalyticsAnswer[];

  const normalizedQuestions = questionRows.map((question) => ({
    id: question.id,
    text: question.text,
    type: question.type,
    options: question.question_options || [],
    answers: answerRows
      .filter((answer) => answer.question_id === question.id)
      .map((answer) => answer.value_json ?? answer.value_text)
  }));

  return NextResponse.json({
    form,
    metrics: {
      total_responses: responseCount || 0,
      latest_submission: responses?.[0]?.submitted_at ?? null,
      total_questions: questions?.length || 0
    },
    questions: normalizedQuestions
  });
}
