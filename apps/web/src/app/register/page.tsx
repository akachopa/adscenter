"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, setWorkspaceId } from "@/lib/api";
import { toast } from "sonner";
import { AuthCard } from "../login/page";

export default function RegisterPage() {
  const r = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [seedDemo, setSeedDemo] = useState(true);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      const d = await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, workspaceName, seedDemo }),
      });
      if (d.workspace?.id) setWorkspaceId(d.workspace.id);
      toast.success(seedDemo ? "Workspace + data demo siap" : "Workspace dibuat");
      r.push("/app");
    } catch (err: any) {
      toast.error(err.message);
    }
  }
  return (
    <AuthCard title="Buat workspace">
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama" required />
        <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <input className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8)" type="password" required />
        <input className="input" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} placeholder="Nama workspace / agensi" />
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          <input type="checkbox" checked={seedDemo} onChange={(e) => setSeedDemo(e.target.checked)} />
          Isi dengan data demo 3 platform (tanpa credential API)
        </label>
        <button className="btn-primary w-full">Daftar</button>
        <p className="text-center text-sm text-zinc-500">
          Sudah punya akun? <Link href="/login" className="text-lime-300">Masuk</Link>
        </p>
      </form>
    </AuthCard>
  );
}
