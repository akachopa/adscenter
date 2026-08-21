"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/shell";
import { toast } from "sonner";

export default function CsvPage() {
  const [text, setText] = useState("date,platform,campaign,spend,impressions,clicks,conversions,conversion_value\n2026-08-20,META,CSV Test,150000,12000,400,12,1800000");
  async function run() {
    const [header, ...lines] = text.trim().split("\n");
    const keys = header.split(",").map((s) => s.trim());
    const rows = lines.map((l) => {
      const cols = l.split(",");
      const o: any = {};
      keys.forEach((k, i) => {
        o[k] = cols[i];
      });
      return o;
    });
    const res = await api("/csv/import", { method: "POST", body: JSON.stringify({ filename: "manual.csv", rows }) });
    toast.success(`Imported ${res.imported} baris`);
  }
  return (
    <div>
      <PageHeader title="CSV Import" subtitle="Fallback resmi jika AMS/API belum eligible. Wajib: date, platform, campaign, spend, impressions, clicks." />
      <Card>
        <textarea className="h-48 w-full rounded-xl border border-white/10 bg-ink-950 p-3 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={run} className="mt-3 rounded-full bg-lime-400 px-4 py-2 text-sm text-ink-950">Import</button>
      </Card>
    </div>
  );
}
