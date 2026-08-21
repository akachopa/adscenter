"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, Cell } from "recharts";
import { Card } from "./shell";
import { cn, idr, num, pct } from "@/lib/format";

export function Kpi({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta?: number | null;
  hint?: string;
}) {
  const up = (delta || 0) > 0;
  return (
    <Card>
      <div className="text-xs uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="stat-num mt-2 font-display text-2xl text-white">{value}</div>
      <div className="mt-1 flex items-center gap-2 text-xs">
        {delta != null && (
          <span className={cn(up ? "text-lime-300" : "text-clay-400")}>{pct(delta)}</span>
        )}
        {hint && <span className="text-zinc-500">{hint}</span>}
      </div>
    </Card>
  );
}

export function SpendChart({ data }: { data: any[] }) {
  return (
    <Card className="h-80">
      <div className="mb-3 text-sm text-zinc-400">Spend vs conversion value</div>
      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={data}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="date" tick={{ fill: "#8b9690", fontSize: 11 }} tickFormatter={(v) => String(v).slice(5)} />
          <YAxis tick={{ fill: "#8b9690", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#141a18", border: "1px solid #2a3531" }} />
          <Area type="monotone" dataKey="spend" stroke="#c8f542" fill="#c8f54233" />
          <Area type="monotone" dataKey="conversionValue" stroke="#e8a87c" fill="#e8a87c22" />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function PlatformBars({ data }: { data: any[] }) {
  const colors: Record<string, string> = { META: "#1877F2", GOOGLE: "#4285F4", TIKTOK: "#69C9D0" };
  return (
    <Card className="h-80">
      <div className="mb-3 text-sm text-zinc-400">Spend per platform</div>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={data}>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="platform" tick={{ fill: "#8b9690", fontSize: 11 }} />
          <YAxis tick={{ fill: "#8b9690", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#141a18", border: "1px solid #2a3531" }} formatter={(v: number) => idr(v)} />
          <Bar dataKey="spend" radius={6}>
            {data.map((d) => (
              <Cell key={d.platform} fill={colors[d.platform] || "#c8f542"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function MetricTable({ rows, columns }: { rows: any[]; columns: Array<{ key: string; label: string; render?: (r: any) => React.ReactNode }> }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="bg-ink-950 text-xs uppercase tracking-wider text-zinc-500">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-3 py-2 font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i} className="border-t border-white/5 hover:bg-white/5">
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-2 stat-num">
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { idr, num };
