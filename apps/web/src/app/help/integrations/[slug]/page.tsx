"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, Card, PageHeader } from "@/components/shell";

export default function GuidePage() {
  const { slug } = useParams<{ slug: string }>();
  const { data } = useQuery({ queryKey: ["guide", slug], queryFn: () => api(`/help/guides/${slug}`) });
  if (!data) return <div>Memuat panduan…</div>;
  const g = data;
  return (
    <div className="max-w-3xl">
      <PageHeader title={g.meta?.name} subtitle={g.hero} actions={<Badge>{g.capability?.ownedAds}</Badge>} />
      <Card className="mb-4 text-sm text-zinc-400">
        <div>Owned: {g.ownedVsCompetitor.owned}</div>
        <div>Competitor: {g.ownedVsCompetitor.competitor}</div>
      </Card>
      {section("1. Apa yang dapat diintegrasikan", g.whatYouGet)}
      {section("2. Persyaratan akun", g.requirements)}
      {section("3. Credential yang diperlukan", g.credentials)}
      {section("4. Permission / scope", g.permissions)}
      <Card className="mb-4">
        <h3 className="mb-2 font-display text-lg">5–7. Cara menghubungkan</h3>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-300">
          {g.steps.map((s: any, i: number) => (
            <li key={i}>
              <b>{s.title}.</b> {s.body}
            </li>
          ))}
        </ol>
      </Card>
      {section("8. Data yang disinkronkan", g.syncedData)}
      <Card className="mb-4 text-sm">9. Frekuensi: {g.syncFrequency}</Card>
      {section("10. Limitasi", g.limitations)}
      {section("11. Cara mengecek koneksi", g.howToCheck)}
      <Card className="mb-4">
        <h3 className="mb-2 font-display text-lg">12. Error umum</h3>
        <ul className="space-y-1 text-sm">
          {g.commonErrors.map((c: string) => (
            <li key={c}>
              <Link className="text-lime-300" href="/help/troubleshooting">{c}</Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="mb-4 text-sm">13. Disconnect: {g.disconnect}</Card>
      <Card className="mb-4">
        <h3 className="mb-2 font-display text-lg">14. Dokumentasi resmi</h3>
        {g.officialDocs.map((d: any) => (
          <div key={d.url}>
            <a className="text-sm text-lime-300" href={d.url} target="_blank" rel="noreferrer">{d.label}</a>
          </div>
        ))}
      </Card>
      <Link href="/app/integrations/new" className="inline-block rounded-full bg-lime-400 px-5 py-2 text-sm font-medium text-ink-950">Connect {g.meta?.shortName}</Link>
    </div>
  );
}

function section(title: string, items: string[]) {
  return (
    <Card className="mb-4">
      <h3 className="mb-2 font-display text-lg">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </Card>
  );
}
