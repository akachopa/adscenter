"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { idr, num } from "@/components/ui";

export function Placeholder({ title, body, metric }: { title: string; body: string; metric: string }) {
  const { data } = useQuery({ queryKey: ["ov"], queryFn: () => api("/analytics/overview") });
  const v = data?.current?.[metric];
  return (
    <div>
      <PageHeader title={title} subtitle={body} />
      <Card>
        <div className="text-xs uppercase text-zinc-500">Platform attributed {metric}</div>
        <div className="mt-2 font-display text-3xl">{metric.includes("spend") || metric === "purchases" ? num(v, 0) : idr(v)}</div>
      </Card>
    </div>
  );
}
