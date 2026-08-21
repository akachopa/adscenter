"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, idr, num } from "@/components/ui";

export default function CampaignsPage() {
  const { data } = useQuery({ queryKey: ["camps"], queryFn: () => api("/analytics/campaigns") });
  return (
    <div>
      <PageHeader title="Campaigns" subtitle="Performa ternormalisasi lintas platform." />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "name", label: "Campaign", render: (r) => <Link className="text-lime-300" href={`/app/campaigns/${r.id}`}>{r.name}</Link> },
          { key: "platform", label: "Platform" },
          { key: "status", label: "Status" },
          { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
          { key: "impressions", label: "Impr.", render: (r) => num(r.impressions, 0) },
          { key: "clicks", label: "Clicks", render: (r) => num(r.clicks, 0) },
          { key: "ctr", label: "CTR", render: (r) => `${num(r.ctr)}%` },
          { key: "cpc", label: "CPC", render: (r) => idr(r.cpc) },
          { key: "conversions", label: "Conv.", render: (r) => num(r.conversions, 1) },
          { key: "cpa", label: "CPA", render: (r) => idr(r.cpa) },
          { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
        ]}
      />
    </div>
  );
}
