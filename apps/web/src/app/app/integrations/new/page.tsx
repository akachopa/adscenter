"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";
import { toast } from "sonner";
import Link from "next/link";

const GROUPS: Record<string, string> = {
  recommended: "Recommended",
  marketplace: "Marketplace",
  professional: "Professional",
  other: "Other",
};

export default function NewIntegration() {
  const { data } = useQuery({ queryKey: ["catalog"], queryFn: () => api("/integrations/catalog") });
  async function connect(slug: string, demo = false) {
    const res = await api(`/integrations/${slug}/connect`, { method: "POST", body: JSON.stringify({ demo }) });
    if (res.url) window.location.href = res.url;
    else {
      toast.success("Demo terhubung & sync jalan");
      window.location.href = "/app/integrations";
    }
  }
  const grouped = Object.keys(GROUPS);
  return (
    <div>
      <PageHeader title="Add Integration" subtitle="OAuth hanya jika credential server sudah diisi. Jika belum, gunakan Demo Mode." />
      {grouped.map((g) => (
        <div key={g} className="mb-6">
          <h2 className="mb-2 text-xs uppercase tracking-widest text-zinc-500">{GROUPS[g]}</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {(data || [])
              .filter((p: any) => p.group === g)
              .map((p: any) => (
                <Card key={p.id}>
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{p.name}</div>
                    <Badge tone={p.capability.ownedAds === "AVAILABLE" ? "lime" : "amber"}>{p.capability.ownedAds}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">{p.capability.notes}</p>
                  <p className="mt-1 text-xs text-zinc-600">Competitor: {p.capability.competitorAds}</p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => connect(p.slug, !p.configured)} className="rounded-full bg-lime-400 px-3 py-1 text-xs font-medium text-ink-950">
                      {p.configured ? "Connect" : "Connect Demo"}
                    </button>
                    <Link href={`/help/integrations/${p.slug}`} className="rounded-full border border-white/15 px-3 py-1 text-xs">
                      Panduan
                    </Link>
                  </div>
                </Card>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
