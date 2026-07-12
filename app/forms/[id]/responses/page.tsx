export const dynamic = "force-dynamic";

import { ResponsesClient } from "@/components/forms/responses-client";

export default async function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResponsesClient formId={id} />;
}
