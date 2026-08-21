"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { MetricTable } from "@/components/ui";

export default function SyncHistory() {
  const { data } = useQuery({ queryKey: ["jobs"], queryFn: () => api("/integrations/jobs/history") });
  return (
    <div>
      <PageHeader title="Sync History" />
      <MetricTable
        rows={data || []}
        columns={[
          { key: "type", label: "Type" },
          { key: "status", label: "Status" },
          { key: "platform", label: "Platform", render: (r) => r.integration?.platform },
          { key: "recordsReceived", label: "Received" },
          { key: "errorCode", label: "Error" },
        ]}
      />
    </div>
  );
}
