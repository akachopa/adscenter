"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, setWorkspaceId } from "@/lib/api";
import { toast } from "sonner";

export default function LoginPage() {
  const r = useRouter();
  const [email, setEmail] = useState("demo@adscenter.local");
  const [password, setPassword] = useState("Demo1234!");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      const d = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      if (d.workspaces?.[0]) setWorkspaceId(d.workspaces[0].id);
      r.push("/app");
    } catch (err: any) {
      toast.error(err.message);
    }
  }
  return (
    <AuthCard title="Masuk ke AdsCenter">
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
        <button className="btn-primary w-full">Masuk</button>
        <p className="text-center text-sm text-zinc-500">
          Belum punya akun? <Link href="/register" className="text-lime-300">Daftar</Link>
        </p>
        <p className="text-center text-xs text-zinc-600">Demo: demo@adscenter.local / Demo1234!</p>
      </form>
    </AuthCard>
  );
}

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-950 grid-bg px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-ink-900 p-8">
        <div className="mb-6 font-display text-2xl text-white">{title}</div>
        <style jsx global>{`
          .input { width:100%; border-radius:12px; border:1px solid rgba(255,255,255,.1); background:#141a18; padding:10px 12px; }
          .btn-primary { border-radius:999px; background:#c8f542; color:#070908; font-weight:600; padding:10px 16px; }
        `}</style>
        {children}
      </div>
    </div>
  );
}
