"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";

export default function IntegrationsPage() {
  const { data } = useQuery({ queryKey: ["integ"], queryFn: () => api("/integrations") });
  return (
    <div>
      <PageHeader
        title="Integrations"
        actions={
          <Link href="/app/integrations/new" className="rounded-full bg-lime-400 px-4 py-2 text-sm font-medium text-ink-950">
            + Add Integration
          </Link>
        }
      />
      <div className="space-y-3">
        {(data || []).map((i: any) => (
          <Link key={i.id} href={`/app/integrations/${i.id}`}>
            <Card className="flex items-center justify-between">
              <div>
                <div className="font-medium">{i.platform}</div>
                <div className="text-sm text-zinc-500">
                  {i.adAccounts?.length || 0} ad accounts · sync {i.lastSyncAt ? new Date(i.lastSyncAt).toLocaleString("id-ID") : "belum"}
                </div>
              </div>
              <Badge tone={i.status === "READY" || i.healthStatus === "HEALTHY" ? "lime" : i.status === "NEEDS_RECONNECT" ? "red" : "amber"}>
                {i.status} · {i.healthStatus}
              </Badge>
            </Card>
          </Link>
        ))}
        {(!data || !data.length) && (
          <p className="text-sm text-zinc-400">
            Belum ada koneksi. Mulai dari <Link href="/help/integrations" className="text-lime-300">Panduan Integrasi</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
