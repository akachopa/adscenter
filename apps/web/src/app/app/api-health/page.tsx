"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable } from "@/components/ui";

export default function ApiHealth() {
  const { data } = useQuery({ queryKey: ["api-status"], queryFn: () => api("/help/api-status") });
  return (
    <div>
      <PageHeader title="API Health" subtitle="Secret tidak ditampilkan. Skor: auth 25% · freshness 25% · reporting 25% · tracking 25%." />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "platform", label: "Platform" },
          { key: "connection", label: "Connection" },
          { key: "authorization", label: "Auth" },
          { key: "status", label: "Status" },
          { key: "healthScore", label: "Score" },
          { key: "apiErrors24h", label: "Errors 24h" },
          { key: "lastError", label: "Last error" },
        ]}
      />
    </div>
  );
}
