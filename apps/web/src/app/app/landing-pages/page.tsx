"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";

export default function LandingPagesPage() {
  const { data } = useQuery({ queryKey: ["lp"], queryFn: () => api("/landing-pages") });
  return (
    <div>
      <PageHeader title="Landing Pages" subtitle="Hanya URL publik. Respect robots/policy. Tidak crawl halaman login-gated." />
      {(data || []).map((p: any) => (
        <Card key={p.id} className="mb-2">
          <div className="font-medium">{p.title || p.url}</div>
          <a className="text-sm text-lime-300" href={p.url} target="_blank">{p.url}</a>
        </Card>
      ))}
    </div>
  );
}
