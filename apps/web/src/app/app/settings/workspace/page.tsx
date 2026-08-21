"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { toast } from "sonner";

export default function WorkspaceSettings() {
  const { data } = useQuery({ queryKey: ["ws"], queryFn: () => api("/workspaces/current") });
  if (!data) return null;
  return (
    <div>
      <PageHeader title="Workspace" />
      <Card className="space-y-3">
        <label className="block text-sm">Nama
          <input defaultValue={data.name} id="nm" className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" />
        </label>
        <button
          className="rounded-full bg-lime-400 px-4 py-2 text-sm text-ink-950"
          onClick={async () => {
            const name = (document.getElementById("nm") as HTMLInputElement).value;
            await api("/workspaces/current", { method: "PATCH", body: JSON.stringify({ name }) });
            toast.success("Tersimpan");
          }}
        >
          Simpan
        </button>
        <p className="text-xs text-zinc-500">Plan {data.plan} · timezone {data.timezone} · {data.defaultCurrency}</p>
      </Card>
    </div>
  );
}
