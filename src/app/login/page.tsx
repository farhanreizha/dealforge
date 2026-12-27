"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, Sparkles, User, Wallet } from "lucide-react";
import type { UserRole } from "@/server/db/schema";

const DEMO_ACCOUNTS: {
  role: UserRole;
  title: string;
  name: string;
  org: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: "creator",
    title: "Creator",
    name: "Raka Pratama",
    org: "Raka Tech Studio",
    desc: "Media Kit, pitching campaign, submit draft & live proof.",
    icon: User,
  },
  {
    role: "campaign_manager",
    title: "Campaign Manager",
    name: "Nadia Kusuma",
    org: "NovaPulse Agency",
    desc: "Review pitch, beri catatan revisi ber-timestamp, verifikasi live.",
    icon: CheckCircle2,
  },
  {
    role: "brand_admin",
    title: "Brand Admin",
    name: "Dimas Wijaya",
    org: "KopiKinetik Indonesia",
    desc: "Kelola campaign, budget, dan approval final (Lock Deal & MoU).",
    icon: Briefcase,
  },
  {
    role: "finance",
    title: "Finance",
    name: "Sinta Maharani",
    org: "KopiKinetik Finance",
    desc: "Verifikasi payout, terbitkan invoice ber-QR, dan laporan keuangan.",
    icon: Wallet,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("creator@dealforge.dev");
  const [password, setPassword] = useState("dealforge123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal login.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSwitch(role: UserRole) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal masuk mode demo.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-[1fr_1.15fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Link href="/" className="inline-flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
              DF
            </span>
            <span className="text-lg">DealForge</span>
          </Link>

          <h1 className="mt-6 text-2xl font-bold">Masuk ke Deal Room</h1>
          <p className="mt-1 text-sm text-slate-600">
            Gunakan akun terdaftar atau klik salah satu peran demo di sebelah kanan.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Masuk"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-4 text-xs text-slate-500">
            Password default semua akun demo: <code className="font-mono">dealforge123</code>
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            1-Click Demo Role Switcher
          </div>
          <h2 className="mt-3 text-xl font-bold">Jelajahi 4 Perspektif Peran</h2>
          <p className="mt-1 text-sm text-slate-600">
            Coba langsung alur sponsorship end-to-end dari Creator hingga Finance tanpa perlu registrasi manual.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoSwitch(acc.role)}
                  className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-400 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    {acc.title}
                  </p>
                  <p className="text-xs font-medium text-indigo-600">
                    {acc.name} · {acc.org}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {acc.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
