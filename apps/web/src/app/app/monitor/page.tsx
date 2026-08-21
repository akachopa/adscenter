"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, idr, num } from "@/components/ui";

export default function Monitor() {
  const { data } = useQuery({ queryKey: ["live"], queryFn: () => api("/analytics/live") });
  return (
    <div>
      <PageHeader title="Live Monitor" subtitle="Masalah hari ini, per campaign. Bukan janji realtime jika API sumber punya latency." />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "platform", label: "Platform" },
          { key: "campaign", label: "Campaign" },
          { key: "status", label: "Status" },
          { key: "spend", label: "Spend today", render: (r) => idr(r.spend) },
          { key: "conversions", label: "Conv.", render: (r) => num(r.conversions, 0) },
          { key: "cpa", label: "CPA", render: (r) => idr(r.cpa) },
          { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
        ]}
      />
    </div>
  );
}
