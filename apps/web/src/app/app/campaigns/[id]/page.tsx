"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";
import { SpendChart, idr, num } from "@/components/ui";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const { data } = useQuery({ queryKey: ["camp", id], queryFn: () => api(`/campaigns/${id}`) });
  if (!data) return <div>Memuat…</div>;
  const c = data.campaign;
  return (
    <div>
      <PageHeader
        title={c.name}
        subtitle={`${c.platform} · ${c.objective || "—"}`}
        actions={<Badge tone={c.status === "ACTIVE" ? "lime" : "amber"}>{c.status}</Badge>}
      />
      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <Card>Spend {idr(data.totals.spend)}</Card>
        <Card>ROAS {num(data.totals.roas)}</Card>
        <Card>Budget harian {idr(c.dailyBudget)}</Card>
        <Card>Akun {c.adAccount?.name}</Card>
      </div>
      <SpendChart data={data.series || []} />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-2 font-display text-lg">Ad Groups</div>
          {(c.adGroups || []).map((g: any) => (
            <div key={g.id} className="border-t border-white/5 py-2 text-sm">
              {g.name} · {g.status}
            </div>
          ))}
        </Card>
        <Card>
          <div className="mb-2 font-display text-lg">Change log</div>
          {(c.changes || []).length === 0 && <div className="text-sm text-zinc-500">Belum ada perubahan terdeteksi.</div>}
          {(c.changes || []).map((ch: any) => (
            <div key={ch.id} className="text-sm">{ch.field}</div>
          ))}
        </Card>
      </div>
    </div>
  );
}
