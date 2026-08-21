"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { idr } from "@/components/ui";
import { toast } from "sonner";

export default function BillingPage() {
  const { data, refetch } = useQuery({ queryKey: ["bill"], queryFn: () => api("/billing") });
  if (!data) return null;
  return (
    <div>
      <PageHeader title="Billing" subtitle="Paket tidak dihitung dari jumlah pemanggilan API." />
      <div className="grid gap-3 md:grid-cols-3">
        {["STARTER", "GROWTH", "AGENCY"].map((p) => (
          <Card key={p}>
            <div className="font-display text-xl">{p}</div>
            <p className="mt-1 text-xs text-zinc-500">
              {p === "STARTER" && "1 company · 3 akun · 30 hari · daily sync"}
              {p === "GROWTH" && "5 klien · 15 akun · 1 tahun · AI + alerts"}
              {p === "AGENCY" && "Multi-client · client viewer · scheduled reports"}
            </p>
            <button
              className="mt-3 rounded-full bg-lime-400 px-3 py-1 text-xs text-ink-950"
              onClick={() => api("/billing/plan", { method: "POST", body: JSON.stringify({ plan: p }) }).then(() => { toast.success("Paket diubah"); refetch(); })}
            >
              Pilih
            </button>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-sm text-zinc-500">
        Usage: {data.usage?.companies}/{data.usage?.companyLimit} company · {data.usage?.accounts}/{data.usage?.accountLimit} akun · {idr(data.plan?.priceMonthlyIdr)}/bulan
      </p>
    </div>
  );
}
