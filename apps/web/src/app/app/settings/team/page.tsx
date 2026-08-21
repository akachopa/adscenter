"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function TeamPage() {
  const { data } = useQuery({ queryKey: ["mem"], queryFn: () => api("/workspaces/current/members") });
  return (
    <div>
      <PageHeader title="Team" subtitle="OWNER, ADMIN, ANALYST, MEDIA_BUYER, VIEWER, CLIENT_VIEWER" />
      {(data || []).map((m: any) => (
        <Card key={m.id} className="mb-2 flex justify-between text-sm">
          <span>{m.user?.name} · {m.user?.email}</span>
          <span className="text-zinc-500">{m.role}</span>
        </Card>
      ))}
    </div>
  );
}
