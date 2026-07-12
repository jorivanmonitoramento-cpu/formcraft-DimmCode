import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { z } from "zod";

const submitSchema = z.object({
  consent_accepted: z.boolean(),
  answers: z.record(z.unknown())
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = submitSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  if (!body.data.consent_accepted) return NextResponse.json({ error: "Consentimento obrigatório." }, { status: 400 });

  const admin = createAdminClient();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: form } = await admin.from("forms").select("*").eq("slug", slug).single();
  if (!form) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  if (form.status !== "published") return NextResponse.json({ error: "Formulário indisponível." }, { status: 403 });
  if ((form.require_login_to_respond || form.allow_one_response_per_user) && !user) return NextResponse.json({ error: "Login obrigatório para responder." }, { status: 401 });

  if (form.allow_one_response_per_user && user) {
    const { data: existing } = await admin.from("responses").select("id").eq("form_id", form.id).eq("user_id", user.id).maybeSingle();
    if (existing) return NextResponse.json({ error: "Você já respondeu este formulário." }, { status: 409 });
  }

  const { data: questions } = await admin.from("questions").select("id, required, text, type").eq("form_id", form.id);
  const questionMap = new Map((questions || []).map((q) => [q.id, q]));

  const missing = (questions || []).filter((q) => {
    if (!q.required) return false;
    const value = body.data.answers[q.id];
    return value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
  });

  if (missing.length) return NextResponse.json({ error: "Existem perguntas obrigatórias sem resposta." }, { status: 400 });

  const headers = request.headers;
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0] ?? null;

  const { data: responseRow, error: responseError } = await admin
    .from("responses")
    .insert({
      form_id: form.id,
      user_id: user?.id ?? null,
      respondent_name: user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? null,
      respondent_email: user?.email ?? null,
      consent_accepted: true,
      consent_accepted_at: new Date().toISOString(),
      ip_address: forwardedFor,
      user_agent: headers.get("user-agent")
    })
    .select("id")
    .single();

  if (responseError || !responseRow) return NextResponse.json({ error: responseError?.message || "Erro ao salvar resposta." }, { status: 500 });

  const answerRows = Object.entries(body.data.answers)
    .filter(([questionId]) => questionMap.has(questionId))
    .map(([questionId, value]) => ({
      response_id: responseRow.id,
      question_id: questionId,
      value_text: Array.isArray(value) || typeof value === "object" ? null : String(value ?? ""),
      value_json: Array.isArray(value) || typeof value === "object" ? value : null
    }));

  if (answerRows.length) {
    const { error: answerError } = await admin.from("answers").insert(answerRows);
    if (answerError) return NextResponse.json({ error: answerError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, response_id: responseRow.id });
}
