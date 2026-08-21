"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader, Badge } from "@/components/shell";

export default function CompetitorsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["comp"], queryFn: () => api("/competitors") });
  const [name, setName] = useState("Kompetitor kopi");
  const create = useMutation({
    mutationFn: () =>
      api("/competitors", {
        method: "POST",
        body: JSON.stringify({ platform: "META", name, advertiserName: name, keyword: "kopi", country: "ID" }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comp"] }),
  });
  return (
    <div>
      <PageHeader title="Competitor Intelligence" subtitle="Hanya sumber resmi/public transparency. Tidak ada scraping Shopee/Tokopedia/X/Pinterest." />
      <Card className="mb-4 flex gap-2">
        <input className="flex-1 rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={() => create.mutate()} className="rounded-full bg-lime-400 px-4 text-sm text-ink-950">Watchlist</button>
      </Card>
      {(data || []).map((w: any) => (
        <Card key={w.id} className="mb-2">
          <div className="flex justify-between">
            <div>
              <div className="font-medium">{w.name}</div>
              <div className="text-xs text-zinc-500">{w.platform} · {w.advertiserName} · {w.country}</div>
            </div>
            <Badge>{w._count?.ads || 0} ads</Badge>
          </div>
          <button className="mt-2 text-xs text-lime-300" onClick={() => api(`/competitors/${w.id}/sync`, { method: "POST" }).then((r) => alert(JSON.stringify(r)))}>
            Sync official API
          </button>
        </Card>
      ))}
    </div>
  );
}
