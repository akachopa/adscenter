"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { idr, num } from "@/components/ui";

export default function CreativesPage() {
  const { data } = useQuery({ queryKey: ["creatives"], queryFn: () => api("/analytics/creatives") });
  return (
    <div>
      <PageHeader title="Creative Intelligence" subtitle="AI tidak menyatakan kausalitas tanpa evidence. Heuristik fatigue: frequency naik + CTR turun + CPC naik." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(data || []).slice(0, 40).map((c: any) => (
          <Card key={c.adId}>
            {c.thumbnailUrl && <img src={c.thumbnailUrl} alt="" className="mb-2 h-36 w-full rounded-lg object-cover" />}
            <div className="text-sm font-medium">{c.title || c.name}</div>
            <div className="text-xs text-zinc-500">{c.platform} · {c.campaign}</div>
            <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
              <span>Spend {idr(c.spend)}</span>
              <span>CTR {num(c.ctr)}%</span>
              <span>CPA {idr(c.cpa)}</span>
              <span>ROAS {num(c.roas)}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
