"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, idr, num } from "@/components/ui";

export default function RoasPage() {
  const { data } = useQuery({ queryKey: ["camps"], queryFn: () => api("/analytics/campaigns") });
  return (
    <div>
      <PageHeader title="ROAS" subtitle="Platform attributed value / spend. Null jika denominator 0." />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "name", label: "Campaign" },
          { key: "platform", label: "Platform" },
          { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
          { key: "conversionValue", label: "Value", render: (r) => idr(r.conversionValue) },
          { key: "roas", label: "Platform ROAS", render: (r) => num(r.roas) },
        ]}
      />
    </div>
  );
}
