"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, idr, num } from "@/components/ui";

export default function AdsPage() {
  const { data } = useQuery({ queryKey: ["ads"], queryFn: () => api("/analytics/ads") });
  return (
    <div>
      <PageHeader title="Ads" />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "id", label: "ID" },
          { key: "platform", label: "Platform" },
          { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
          { key: "ctr", label: "CTR", render: (r) => `${num(r.ctr)}%` },
          { key: "cpa", label: "CPA", render: (r) => idr(r.cpa) },
          { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
        ]}
      />
    </div>
  );
}
