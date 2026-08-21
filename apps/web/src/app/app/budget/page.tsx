"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";
import { idr, num } from "@/components/ui";

export default function BudgetPage() {
  const { data } = useQuery({ queryKey: ["budget"], queryFn: () => api("/analytics/budget") });
  if (!data) return null;
  const tone = data.status === "CRITICAL" ? "red" : data.status === "OVERSPEND" ? "amber" : data.status === "UNDERSPEND" ? "blue" : "lime";
  return (
    <div>
      <PageHeader title="Budget pacing" actions={<Badge tone={tone}>{data.status}</Badge>} />
      <div className="grid gap-3 md:grid-cols-4">
        <Card>Monthly {idr(data.monthly)}</Card>
        <Card>Actual {idr(data.actual)}</Card>
        <Card>Expected to date {idr(data.expected)}</Card>
        <Card>Projected EOM {idr(data.projected)}</Card>
      </div>
      <p className="mt-4 text-sm text-zinc-500">Velocity {num(data.spendVelocity)} · remaining {idr(data.remaining)} · variance {idr(data.variance)}</p>
    </div>
  );
}
