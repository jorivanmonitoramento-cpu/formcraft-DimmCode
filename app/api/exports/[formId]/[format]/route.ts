import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { escapeXml } from "@/lib/utils";

export const runtime = "nodejs";

type ExportQuestion = { id: string; text: string; order_index?: number | null };
type ExportAnswer = { question_id: string; value_text: string | null; value_json: unknown };
type ExportResponse = {
  id: string;
  respondent_name: string | null;
  respondent_email: string | null;
  submitted_at: string;
  answers?: ExportAnswer[] | null;
};

function csvEscape(value: unknown) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function escapePdfText(value: unknown) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[\r\n]+/g, " ");
}

function createPdfBuffer(formTitle: string, rows: Record<string, unknown>[]): Buffer {
  const lines: string[] = [];
  lines.push(formTitle);
  lines.push(`Relatório gerado em ${new Date().toLocaleString("pt-BR")}`);
  lines.push(`Total de respostas: ${rows.length}`);
  lines.push("");

  rows.forEach((row, index) => {
    lines.push(`Resposta #${index + 1}`);
    Object.entries(row).forEach(([key, value]) => {
      const printable = Array.isArray(value) ? value.join(", ") : String(value ?? "");
      lines.push(`${key}: ${printable || "—"}`);
    });
    lines.push("");
  });

  const safeLines = lines.flatMap((line) => {
    const text = escapePdfText(line);
    const chunks = text.match(/.{1,95}/g);
    return chunks?.length ? chunks : [""];
  });

  const content = ["BT", "/F1 10 Tf", "50 790 Td"];
  safeLines.forEach((line, index) => {
    if (index > 0) content.push("0 -14 Td");
    content.push(`(${line}) Tj`);
  });
  content.push("ET");

  const stream = content.join("\n");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += object;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "utf-8");
}
export async function GET(_request: Request, { params }: { params: Promise<{ formId: string; format: string }> }) {
  const { formId, format } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { data: form } = await admin.from("forms").select("id,title,slug,creator_id").eq("id", formId).single();
  if (!form) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  if (form.creator_id !== user.id) return NextResponse.json({ error: "Sem permissão." }, { status: 403 });

  const [{ data: questions }, { data: responses }] = await Promise.all([
    admin.from("questions").select("id,text,order_index").eq("form_id", formId).order("order_index"),
    admin.from("responses").select("id,respondent_name,respondent_email,submitted_at,answers(question_id,value_text,value_json)").eq("form_id", formId).order("submitted_at", { ascending: false })
  ]);

  const questionRows = (questions || []) as ExportQuestion[];
  const responseRows = (responses || []) as ExportResponse[];

  const rows = responseRows.map((response) => {
    const row: Record<string, unknown> = {
      respondente: response.respondent_name || "",
      email: response.respondent_email || "",
      enviado_em: response.submitted_at
    };
    for (const question of questionRows) {
      const answer = (response.answers || []).find((a) => a.question_id === question.id);
      row[question.text] = answer?.value_json ?? answer?.value_text ?? "";
    }
    return row;
  });

  const filenameBase = `respostas-${form.slug}`;

  if (format === "json") {
    return new NextResponse(JSON.stringify({ form: { title: form.title, slug: form.slug }, rows }, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="${filenameBase}.json"` }
    });
  }

  if (format === "xml") {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<formulario titulo="${escapeXml(form.title)}">\n${rows.map((row) => `  <resposta>\n${Object.entries(row).map(([key, value]) => `    <campo nome="${escapeXml(key)}">${escapeXml(Array.isArray(value) ? value.join(", ") : value)}</campo>`).join("\n")}\n  </resposta>`).join("\n")}\n</formulario>`;
    return new NextResponse(xml, {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Content-Disposition": `attachment; filename="${filenameBase}.xml"` }
    });
  }

  if (format === "pdf") {
    const pdf = createPdfBuffer(form.title, rows);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filenameBase}.pdf"` }
    });
  }

  const headers = ["respondente", "email", "enviado_em", ...questionRows.map((q) => q.text)];
  const csv = [headers.map(csvEscape).join(","), ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))].join("\n");
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filenameBase}.csv"` }
  });
}
