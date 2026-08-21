"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";
import { toast } from "sonner";

export default function IntegrationDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, refetch } = useQuery({ queryKey: ["integ", id], queryFn: () => api(`/integrations/${id}`) });
  if (!data) return null;
  async function diagnose() {
    const d = await api(`/integrations/${id}/diagnose`, { method: "POST" });
    toast.message(d.ok ? "Diagnostik lulus" : "Ada temuan", { description: JSON.stringify(d.checks) });
    refetch();
  }
  return (
    <div>
      <PageHeader
        title={data.platform}
        actions={
          <div className="flex gap-2">
            <button onClick={() => api(`/integrations/${id}/sync`, { method: "POST" }).then(() => toast.success("Sync diantrikan"))} className="rounded-full bg-lime-400 px-4 py-2 text-sm text-ink-950">
              Sync
            </button>
            <button onClick={diagnose} className="rounded-full border border-white/15 px-4 py-2 text-sm">
              Run Diagnostic
            </button>
            <button
              onClick={async () => {
                await api(`/integrations/${id}`, { method: "DELETE" });
                router.push("/app/integrations");
              }}
              className="rounded-full border border-red-400/30 px-4 py-2 text-sm text-red-300"
            >
              Disconnect
            </button>
          </div>
        }
      />
      <Badge>{data.status}</Badge>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(data.adAccounts || []).map((a: any) => (
          <Card key={a.id}>
            <div className="font-medium">{a.name}</div>
            <div className="text-xs text-zinc-500">{a.externalId} · {a.currency} · {a.timezone}</div>
          </Card>
        ))}
      </div>
      <h2 className="mt-6 font-display text-xl">Sync jobs</h2>
      {(data.syncJobs || []).map((j: any) => (
        <Card key={j.id} className="mt-2 text-sm">
          {j.type} · {j.status} · recv {j.recordsReceived} / ins {j.recordsInserted} {j.errorCode && `· ${j.errorCode}`}
        </Card>
      ))}
    </div>
  );
}
