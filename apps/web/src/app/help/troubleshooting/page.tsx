"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { ERROR_KB } from "@adscenter/shared";

export default function Troubleshooting() {
  const [code, setCode] = useState("TOKEN_EXPIRED");
  const [kb, setKb] = useState<any>(ERROR_KB.TOKEN_EXPIRED);
  async function load(c: string) {
    setCode(c);
    setKb(await api(`/help/errors/${c}`));
  }
  return (
    <div>
      <PageHeader title="Troubleshooting" subtitle="Setiap error: apa yang terjadi, kenapa, cara perbaiki, apakah data aman." />
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.keys(ERROR_KB).map((c) => (
          <button key={c} onClick={() => load(c)} className="rounded-full border border-white/10 px-3 py-1 text-xs">
            {c}
          </button>
        ))}
      </div>
      {kb && (
        <Card className="space-y-2 text-sm">
          <div className="font-display text-2xl">{kb.title}</div>
          <p><b>What happened?</b> {kb.what}</p>
          <p><b>Why?</b> {kb.why}</p>
          <p><b>How to fix?</b> {kb.how}</p>
          <p><b>Is data safe?</b> {kb.dataSafe}</p>
        </Card>
      )}
    </div>
  );
}
