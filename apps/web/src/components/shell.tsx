"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  BookOpen,
  Brain,
  Building2,
  CircleDollarSign,
  CreditCard,
  FileSpreadsheet,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  Link2,
  LogOut,
  Megaphone,
  Plug,
  Search,
  Settings,
  Sparkles,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { api, setWorkspaceId } from "@/lib/api";
import { useAuth } from "@/lib/store";
import { cn } from "@/lib/format";

const NAV = [
  {
    label: "Overview",
    items: [
      { href: "/app", icon: LayoutDashboard, label: "Dashboard" },
      { href: "/app/monitor", icon: Activity, label: "Live Monitor" },
    ],
  },
  {
    label: "Performance",
    items: [
      { href: "/app/campaigns", icon: Megaphone, label: "Campaigns" },
      { href: "/app/ad-groups", icon: Target, label: "Ad Groups" },
      { href: "/app/ads", icon: Sparkles, label: "Ads" },
      { href: "/app/creatives", icon: FileSpreadsheet, label: "Creatives" },
      { href: "/app/platforms", icon: Gauge, label: "Platforms" },
      { href: "/app/budget", icon: Wallet, label: "Budget" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/app/ai", icon: Brain, label: "AI Insights" },
      { href: "/app/competitors", icon: Search, label: "Competitors" },
      { href: "/app/landing-pages", icon: Link2, label: "Landing Pages" },
      { href: "/app/trends", icon: Activity, label: "Trends" },
    ],
  },
  {
    label: "Revenue",
    items: [
      { href: "/app/leads", icon: Users, label: "Leads" },
      { href: "/app/sales", icon: CircleDollarSign, label: "Sales" },
      { href: "/app/attribution", icon: Target, label: "Attribution" },
      { href: "/app/roas", icon: Gauge, label: "ROAS" },
    ],
  },
  {
    label: "Automation",
    items: [
      { href: "/app/alerts", icon: Bell, label: "Alerts" },
      { href: "/app/rules", icon: Settings, label: "Rules" },
      { href: "/app/reports", icon: FileSpreadsheet, label: "Scheduled Reports" },
    ],
  },
  {
    label: "Integrations",
    items: [
      { href: "/app/integrations", icon: Plug, label: "Connected Accounts" },
      { href: "/app/integrations/new", icon: Plug, label: "Add Integration" },
      { href: "/app/sync-history", icon: Activity, label: "Sync History" },
      { href: "/app/api-health", icon: Gauge, label: "API Health" },
      { href: "/app/csv", icon: FileSpreadsheet, label: "CSV Import" },
    ],
  },
  {
    label: "Help",
    items: [
      { href: "/help/integrations", icon: BookOpen, label: "Panduan Integrasi" },
      { href: "/help/api-status", icon: Gauge, label: "API Status" },
      { href: "/help/troubleshooting", icon: HelpCircle, label: "Troubleshooting" },
      { href: "/help/changelog", icon: BookOpen, label: "Changelog" },
    ],
  },
  {
    label: "Settings",
    items: [
      { href: "/app/settings/workspace", icon: Settings, label: "Workspace" },
      { href: "/app/settings/company", icon: Building2, label: "Company" },
      { href: "/app/settings/team", icon: Users, label: "Team" },
      { href: "/app/settings/notifications", icon: Bell, label: "Notifications" },
      { href: "/app/settings/billing", icon: CreditCard, label: "Billing" },
    ],
  },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any>(null);

  useEffect(() => {
    api("/auth/me")
      .then((d) => {
        auth.setAuth(d.user, d.workspaces);
        if (d.workspaces?.[0]) {
          const saved = localStorage.getItem("workspaceId");
          const ws = d.workspaces.find((w: any) => w.id === saved) || d.workspaces[0];
          setWorkspaceId(ws.id);
          auth.setCurrent(ws);
        }
      })
      .catch(() => router.push("/login"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!q) return setHits(null);
    const t = setTimeout(() => {
      api(`/search?q=${encodeURIComponent(q)}`).then(setHits).catch(() => setHits(null));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    auth.logout();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-ink-900 text-zinc-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto border-r border-white/5 bg-ink-950/90 px-3 py-4 lg:block">
        <Link href="/app" className="mb-6 flex items-center gap-2 px-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime-400 text-ink-950 font-display font-bold">A</span>
          <div>
            <div className="font-display text-lg leading-none">AdsCenter</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Intelligence</div>
          </div>
        </Link>
        {auth.workspaces.length > 1 && (
          <select
            className="mb-4 w-full rounded-lg border border-white/10 bg-ink-800 px-2 py-2 text-sm"
            value={auth.current?.id}
            onChange={(e) => {
              const ws = auth.workspaces.find((w) => w.id === e.target.value);
              if (ws) {
                setWorkspaceId(ws.id);
                auth.setCurrent(ws);
                window.location.reload();
              }
            }}
          >
            {auth.workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        )}
        {NAV.map((g) => (
          <div key={g.label} className="mb-4">
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">{g.label}</div>
            {g.items.map((it) => {
              const active = path === it.href || (it.href !== "/app" && path.startsWith(it.href));
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className={cn(
                    "mb-0.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm",
                    active ? "bg-lime-400/15 text-lime-300" : "text-zinc-400 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon size={15} />
                  {it.label}
                </Link>
              );
            })}
          </div>
        ))}
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/5 bg-ink-900/80 px-4 py-3 backdrop-blur">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari campaign, iklan, klien, kompetitor…"
              className="w-full rounded-xl border border-white/10 bg-ink-800 py-2 pl-9 pr-3 text-sm outline-none focus:border-lime-400/40"
            />
            {hits && (
              <div className="absolute mt-1 w-full rounded-xl border border-white/10 bg-ink-800 p-2 text-sm shadow-xl">
                {["campaigns", "ads", "companies", "competitors"].map((k) =>
                  hits[k]?.length ? (
                    <div key={k} className="mb-2">
                      <div className="px-2 text-[10px] uppercase text-zinc-500">{k}</div>
                      {hits[k].map((r: any) => (
                        <div key={r.id} className="rounded px-2 py-1 hover:bg-white/5">
                          {r.name || r.advertiserName}
                        </div>
                      ))}
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </div>
          <Link href="/app/alerts" className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white">
            <Bell size={16} />
          </Link>
          <button onClick={logout} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-400 hover:text-white">
            {auth.user?.name}
            <LogOut size={14} />
          </button>
        </header>
        <main className="p-4 pb-24 lg:p-6">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-ink-950/95 py-2 text-[11px] lg:hidden">
        {[
          ["/app", "Home"],
          ["/app/campaigns", "Performa"],
          ["/app/ai", "AI"],
          ["/app/alerts", "Alerts"],
          ["/app/integrations", "Lainnya"],
        ].map(([h, l]) => (
          <Link key={h} href={h} className={cn("text-center", path.startsWith(h) ? "text-lime-300" : "text-zinc-500")}>
            {l}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-white/10 bg-ink-800/70 p-4", className)}>{children}</div>;
}

export function Badge({ children, tone = "zinc" }: { children: React.ReactNode; tone?: string }) {
  const map: Record<string, string> = {
    zinc: "bg-white/10 text-zinc-300",
    lime: "bg-lime-400/15 text-lime-300",
    red: "bg-red-500/15 text-red-300",
    amber: "bg-amber-400/15 text-amber-300",
    blue: "bg-sky-400/15 text-sky-300",
  };
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", map[tone] || map.zinc)}>{children}</span>;
}
