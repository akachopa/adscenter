"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function ReportsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["reports"], queryFn: () => api("/reports") });
  const create = useMutation({
    mutationFn: () => api("/reports", { method: "POST", body: JSON.stringify({ name: "Weekly executive", cadence: "WEEKLY", recipients: [] }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reports"] }),
  });
  return (
    <div>
      <PageHeader
        title="Scheduled Reports"
        actions={
          <button onClick={() => create.mutate()} className="rounded-full bg-lime-400 px-4 py-2 text-sm text-ink-950">
            Buat weekly
          </button>
        }
      />
      {(data || []).map((r: any) => (
        <Card key={r.id} className="mb-2">{r.name} · {r.cadence}</Card>
      ))}
    </div>
  );
}
