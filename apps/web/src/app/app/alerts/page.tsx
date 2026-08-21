"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";

export default function AlertsPage() {
  const { data } = useQuery({ queryKey: ["alerts"], queryFn: () => api("/alerts") });
  return (
    <div>
      <PageHeader title="Alerts" />
      <div className="space-y-2">
        {(data || []).map((a: any) => (
          <Card key={a.id} className="flex items-start justify-between gap-3">
            <div>
              <div className="font-medium">{a.title}</div>
              <div className="text-sm text-zinc-400">{a.message}</div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={a.severity === "CRITICAL" ? "red" : a.severity === "WARNING" ? "amber" : "lime"}>{a.severity}</Badge>
              {!a.acknowledgedAt && (
                <button className="text-xs text-lime-300" onClick={() => api(`/alerts/${a.id}/ack`, { method: "PATCH" })}>
                  Ack
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
