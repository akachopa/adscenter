"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function Changelog() {
  const { data } = useQuery({ queryKey: ["cl"], queryFn: () => api("/help/changelog") });
  return (
    <div>
      <PageHeader title="Changelog" />
      {(data || []).map((c: any) => (
        <Card key={c.date} className="mb-2">
          <div className="text-xs text-zinc-500">{c.date}</div>
          <div className="font-medium">{c.title}</div>
          <p className="text-sm text-zinc-400">{c.body}</p>
        </Card>
      ))}
    </div>
  );
}
