import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { data: form } = await admin.from("forms").select("id,title,slug,creator_id").eq("id", id).single();
  if (!form) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  if (form.creator_id !== user.id) return NextResponse.json({ error: "Sem permissão." }, { status: 403 });

  const [{ data: questions }, { data: responses }] = await Promise.all([
    admin.from("questions").select("id,text,type,order_index").eq("form_id", id).order("order_index"),
    admin.from("responses").select("id,respondent_name,respondent_email,submitted_at,answers(question_id,value_text,value_json)").eq("form_id", id).order("submitted_at", { ascending: false })
  ]);

  return NextResponse.json({ form, questions: questions || [], responses: responses || [] });
}
