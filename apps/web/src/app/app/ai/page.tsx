"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader, Badge } from "@/components/shell";
import { toast } from "sonner";

export default function AiPage() {
  const qc = useQueryClient();
  const { data: insights } = useQuery({ queryKey: ["insights"], queryFn: () => api("/ai/insights") });
  const [msg, setMsg] = useState("Kenapa ROAS turun minggu ini?");
  const [answer, setAnswer] = useState<any>(null);
  const chat = useMutation({
    mutationFn: () => api("/ai/chat", { method: "POST", body: JSON.stringify({ message: msg }) }),
    onSuccess: setAnswer,
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <div>
      <PageHeader
        title="AI Ads Analyst"
        subtitle="Read-only. Jawaban wajib menyertakan evidence metrik. Tidak bisa pause campaign atau ubah budget."
        actions={
          <button
            className="rounded-full bg-lime-400 px-4 py-2 text-sm font-medium text-ink-950"
            onClick={() => api("/ai/insights/generate", { method: "POST" }).then(() => qc.invalidateQueries({ queryKey: ["insights"] }))}
          >
            Generate brief
          </button>
        }
      />
      <Card className="mb-6">
        <textarea className="w-full rounded-xl border border-white/10 bg-ink-950 p-3 text-sm" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
        <button onClick={() => chat.mutate()} className="mt-2 rounded-full bg-lime-400 px-4 py-2 text-sm font-medium text-ink-950">
          Tanya
        </button>
        {answer && (
          <pre className="mt-4 whitespace-pre-wrap text-sm text-zinc-300">{answer.answer}</pre>
        )}
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {(insights || []).map((i: any) => (
          <Card key={i.id}>
            <div className="mb-1 flex items-center justify-between">
              <div className="font-medium">{i.title}</div>
              <Badge>{i.type}</Badge>
            </div>
            <p className="text-sm text-zinc-400">{i.summary}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
