export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NewFormClient } from "@/components/forms/new-form-client";

export default async function NewFormPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) redirect("/");

  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm font-black uppercase tracking-widest text-brand-600">Novo formulário</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Crie a base do formulário</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Depois você poderá adicionar sessões, perguntas, opções, tema e publicar.</p>
        <NewFormClient />
      </div>
    </main>
  );
}
