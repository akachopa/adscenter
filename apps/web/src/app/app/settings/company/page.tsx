"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function CompanySettings() {
  const { data } = useQuery({ queryKey: ["co"], queryFn: () => api("/companies") });
  return (
    <div>
      <PageHeader title="Company / Client" subtitle="Agency: setiap klien adalah company di workspace yang sama." />
      {(data || []).map((c: any) => (
        <Card key={c.id} className="mb-2">
          <div className="font-medium">{c.name}</div>
          <div className="text-xs text-zinc-500">{c.industry} · {c.country} · brands: {(c.brands || []).map((b: any) => b.name).join(", ")}</div>
        </Card>
      ))}
    </div>
  );
}
