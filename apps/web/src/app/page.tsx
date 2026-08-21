"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-ink-950 text-zinc-100 grid-bg">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-400 text-ink-950 font-display text-xl font-bold">A</span>
          <span className="font-display text-xl">AdsCenter</span>
        </div>
        <nav className="flex items-center gap-4 text-sm text-zinc-400">
          <Link href="/help/integrations">Panduan Integrasi</Link>
          <Link href="/login">Masuk</Link>
          <Link href="/register" className="rounded-full bg-lime-400 px-4 py-2 font-medium text-ink-950">
            Coba demo
          </Link>
        </nav>
      </header>
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <p className="mb-4 text-xs uppercase tracking-[0.3em] text-lime-300">AI Advertising Intelligence Platform</p>
        <h1 className="max-w-4xl font-display text-5xl leading-[1.05] text-white md:text-7xl">
          Semua akun iklan. Semua performa. Semua insight.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-zinc-400">
          Hubungkan Meta, Google, TikTok, dan platform lain. Data dinormalisasi, diwaspadai, lalu dijelaskan — tanpa mengutak-atik campaign secara otomatis.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-lime-400 px-6 py-3 font-medium text-ink-950 shadow-glow">
            Mulai workspace <ArrowRight size={16} />
          </Link>
          <Link href="/login" className="rounded-full border border-white/15 px-6 py-3 text-sm">
            Masuk ke akun demo
          </Link>
        </div>
        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            ["CONNECT", "OAuth resmi + CSV fallback. Token tidak pernah tampil di browser."],
            ["MONITOR", "Spend, ROAS, pacing, dan health skor — dengan badge data freshness."],
            ["UNDERSTAND", "AI analyst memakai tool metrik, bukan dump database mentah."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-white/10 bg-ink-900/80 p-5">
              <div className="font-mono text-xs text-lime-300">{t}</div>
              <p className="mt-2 text-sm text-zinc-400">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
