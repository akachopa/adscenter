"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, PlatformBars, idr, num } from "@/components/ui";

export default function PlatformsPage() {
  const { data } = useQuery({ queryKey: ["ov"], queryFn: () => api("/analytics/overview") });
  return (
    <div>
      <PageHeader title="Platforms" subtitle="Perbandingan owned ads. ROAS tidak dijumlahkan naif antar platform." />
      <PlatformBars data={data?.platforms || []} />
      <div className="mt-4">
        <MetricTable
          rows={data?.platforms || []}
          columns={[
            { key: "platform", label: "Platform" },
            { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
            { key: "conversionValue", label: "Value", render: (r) => idr(r.conversionValue) },
            { key: "roas", label: "Platform ROAS", render: (r) => num(r.roas) },
          ]}
        />
      </div>
    </div>
  );
}
