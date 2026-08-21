"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function RulesPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["rules"], queryFn: () => api("/alert-rules") });
  const [name, setName] = useState("ROAS rendah");
  const create = useMutation({
    mutationFn: () =>
      api("/alert-rules", {
        method: "POST",
        body: JSON.stringify({ name, metric: "roas", operator: "lt", threshold: 1.5, minimumSpend: 500000 }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rules"] }),
  });
  return (
    <div>
      <PageHeader title="Alert rules" />
      <Card className="mb-4 flex gap-2">
        <input className="flex-1 rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={() => create.mutate()} className="rounded-full bg-lime-400 px-4 text-sm font-medium text-ink-950">
          Tambah
        </button>
      </Card>
      {(data || []).map((r: any) => (
        <Card key={r.id} className="mb-2 text-sm">
          {r.name} · {r.metric} {r.operator} {r.threshold}
        </Card>
      ))}
    </div>
  );
}
