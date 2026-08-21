"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, PageHeader } from "@/components/shell";
import { Kpi, MetricTable, PlatformBars, SpendChart, idr, num } from "@/components/ui";

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ["overview"], queryFn: () => api("/analytics/overview") });
  const { data: camps } = useQuery({ queryKey: ["camps"], queryFn: () => api("/analytics/campaigns") });
  const { data: insights } = useQuery({ queryKey: ["insights"], queryFn: () => api("/ai/insights") });
  const { data: alerts } = useQuery({ queryKey: ["alerts"], queryFn: () => api("/alerts") });
  const { data: integ } = useQuery({ queryKey: ["integ"], queryFn: () => api("/integrations") });

  if (isLoading || !data) return <div className="text-zinc-500">Memuat dashboard…</div>;
  const c = data.current || {};
  const d = data.delta || {};

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Last updated ${data.lastUpdated ? new Date(data.lastUpdated).toLocaleString("id-ID") : "—"} WIB`}
        actions={<Badge tone={data.freshness === "Fresh" ? "lime" : data.freshness === "Stale" ? "red" : "amber"}>{data.freshness}</Badge>}
      />
      <div className="grid gap-3 md:grid-cols-4">
        <Kpi label="Total Spend" value={idr(c.spend)} delta={d.spend} />
        <Kpi label="Revenue / Value" value={idr(c.conversionValue)} delta={d.conversionValue} hint="Platform attributed" />
        <Kpi label="ROAS" value={num(c.roas)} delta={d.roas} hint="Bukan blended CRM" />
        <Kpi label="Conversions" value={num(c.conversions, 0)} delta={d.conversions} />
        <Kpi label="CPA" value={idr(c.cpa)} delta={d.cpa} />
        <Kpi label="Clicks" value={num(c.clicks, 0)} delta={d.clicks} />
        <Kpi label="CTR" value={`${num(c.ctr)}%`} delta={d.ctr} />
        <Kpi label="Active Campaigns" value={String(data.activeCampaigns ?? "—")} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SpendChart data={data.series || []} />
        <PlatformBars data={data.platforms || []} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 font-display text-xl">Top campaigns</h2>
          <MetricTable
            rows={(camps || []).slice(0, 6)}
            columns={[
              { key: "name", label: "Campaign" },
              { key: "platform", label: "Platform" },
              { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
              { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-2 font-display text-xl">Underperforming</h2>
          <MetricTable
            rows={(camps || []).filter((x: any) => (x.roas || 0) < 1.3).slice(0, 6)}
            columns={[
              { key: "name", label: "Campaign" },
              { key: "cpa", label: "CPA", render: (r) => idr(r.cpa) },
              { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
            ]}
          />
        </section>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Box title="AI findings" href="/app/ai">
          {(insights || []).slice(0, 4).map((i: any) => (
            <div key={i.id} className="border-t border-white/5 py-2 text-sm">
              <div className="text-white">{i.title}</div>
              <div className="text-zinc-500">{i.summary}</div>
            </div>
          ))}
        </Box>
        <Box title="Recent alerts" href="/app/alerts">
          {(alerts || []).slice(0, 4).map((i: any) => (
            <div key={i.id} className="border-t border-white/5 py-2 text-sm">
              <div className="text-white">{i.title}</div>
              <div className="text-zinc-500">{i.severity}</div>
            </div>
          ))}
        </Box>
        <Box title="Integration health" href="/app/api-health">
          {(integ || []).map((i: any) => (
            <div key={i.id} className="flex items-center justify-between border-t border-white/5 py-2 text-sm">
              <span>{i.platform}</span>
              <Badge tone={i.healthStatus === "HEALTHY" ? "lime" : "amber"}>{i.healthScore} {i.healthStatus}</Badge>
            </div>
          ))}
          {(!integ || !integ.length) && (
            <Link href="/help/integrations" className="text-sm text-lime-300">
              Belum ada koneksi — buka Panduan Integrasi
            </Link>
          )}
        </Box>
      </div>
    </div>
  );
}

function Box({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-ink-800/70 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-display text-xl">{title}</h2>
        <Link href={href} className="text-xs text-lime-300">Lihat</Link>
      </div>
      {children}
    </div>
  );
}
