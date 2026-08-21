"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";

export default function GuidesIndex() {
  const { data } = useQuery({ queryKey: ["guides"], queryFn: () => api("/help/guides") });
  return (
    <div>
      <PageHeader
        title="Hubungkan Platform Iklan"
        subtitle="Integrasikan akun iklan Anda agar seluruh performa dapat dipantau dari satu dashboard."
      />
      <div className="grid gap-3 md:grid-cols-3">
        {(data || []).map((g: any) => (
          <Card key={g.slug}>
            <div className="flex items-start justify-between gap-2">
              <div className="font-medium">{g.meta?.name}</div>
              <Badge tone={g.capability?.ownedAds === "AVAILABLE" ? "lime" : "amber"}>{g.availabilityLabel}</Badge>
            </div>
            <p className="mt-2 text-xs text-zinc-400">{g.summary}</p>
            <p className="mt-1 text-xs text-zinc-500">Owned: {g.ownedVsCompetitor.owned}</p>
            <p className="text-xs text-zinc-500">Competitor: {g.ownedVsCompetitor.competitor}</p>
            <p className="mt-1 text-xs">Setup: {g.estimatedSetup}</p>
            <div className="mt-3 flex gap-2">
              <Link href={`/app/integrations/new`} className="rounded-full bg-lime-400 px-3 py-1 text-xs text-ink-950">Connect</Link>
              <Link href={`/help/integrations/${g.slug}`} className="rounded-full border border-white/15 px-3 py-1 text-xs">Panduan</Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
