"use client";

import { Copy, Check } from "lucide-react";
import { useState } from "react";

export function CopyLinkButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button onClick={copy} className="btn-secondary" type="button">
      {copied ? <Check size={17} /> : <Copy size={17} />}
      {copied ? "Copiado" : "Copiar link"}
    </button>
  );
}
