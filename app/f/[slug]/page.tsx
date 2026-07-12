export const dynamic = "force-dynamic";

import { PublicFormClient } from "@/components/forms/public-form-client";

export default async function PublicFormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PublicFormClient slug={slug} />;
}
