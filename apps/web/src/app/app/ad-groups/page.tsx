"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable, idr, num } from "@/components/ui";

export default function AdGroupsPage() {
  const { data } = useQuery({ queryKey: ["ags"], queryFn: () => api("/analytics/ad-groups") });
  return (
    <div>
      <PageHeader title="Ad Groups" subtitle="Termasuk Meta Ad Set, Google Ad Group, TikTok Ad Group, Snap Ad Squad, X Line Item." />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "id", label: "ID" },
          { key: "platform", label: "Platform" },
          { key: "spend", label: "Spend", render: (r) => idr(r.spend) },
          { key: "clicks", label: "Clicks", render: (r) => num(r.clicks, 0) },
          { key: "roas", label: "ROAS", render: (r) => num(r.roas) },
        ]}
      />
    </div>
  );
}
