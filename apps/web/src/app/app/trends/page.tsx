"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell";
import { SpendChart } from "@/components/ui";

export default function TrendsPage() {
  const { data } = useQuery({ queryKey: ["ov"], queryFn: () => api("/analytics/overview") });
  return (
    <div>
      <PageHeader title="Trends" subtitle="Hourly lintas platform tidak dibandingkan tanpa normalisasi timezone." />
      <SpendChart data={data?.series || []} />
    </div>
  );
}
