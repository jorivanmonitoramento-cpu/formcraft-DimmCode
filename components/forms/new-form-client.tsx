"use client";

import { createLazyClient } from "@/lib/supabase/browser";
import { slugify } from "@/lib/utils";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function NewFormClient() {
  const supabase = createLazyClient();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Você precisa estar logado.");
      setLoading(false);
      return;
    }

    const baseSlug = slugify(title || "novo-formulario");
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

    const { data, error: insertError } = await supabase
      .from("forms")
      .insert({
        title,
        description,
        slug,
        creator_id: user.id,
        status: "draft",
        allow_one_response_per_user: true,
        require_login_to_respond: true
      })
      .select("id")
      .single();

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push(`/forms/${data.id}/builder`);
  }

  return (
    <form onSubmit={createForm} className="card mt-8 space-y-5 p-6">
      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</div>}
      <div className="space-y-2">
        <label className="label">Título</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required className="input" placeholder="Ex.: Pesquisa de satisfação" />
      </div>
      <div className="space-y-2">
        <label className="label">Descrição</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input min-h-32" placeholder="Explique a finalidade do formulário." />
      </div>
      <button className="btn-primary w-full" disabled={loading}>
        <Save size={18} /> {loading ? "Criando..." : "Criar formulário"}
      </button>
    </form>
  );
}
