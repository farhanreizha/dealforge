import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Handshake, ShieldCheck, Wallet } from "lucide-react";
import { getSessionUser, ROLE_HOME_PATH } from "@/server/auth/session";

export default async function HomePage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5 font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-sm text-white">
            DF
          </span>
          <span className="text-xl tracking-tight">DealForge</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/verify/df-mou-9f81a2c4"
            className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900"
          >
            Demo Verifikasi QR
          </Link>
          <Link
            href={user ? ROLE_HOME_PATH[user.role] : "/login"}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
          >
            {user ? "Buka Dashboard" : "Masuk Demo"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-14">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            Creator & Brand Sponsorship Deal Room · MVP Phase 1
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Kelola Sponsorship dari Pitching hingga Payout dalam Satu Deal Room.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
            DealForge menggantikan DM, spreadsheet, dan revisi video yang tercecer dengan
            alur kerja 4-peran terstruktur: Media Kit Snapshot, Timestamped Revision Notes,
            MoU/Invoice ber-QR verifikasi publik, dan Milestone-Gated Payout.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={user ? ROLE_HOME_PATH[user.role] : "/login"}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400"
            >
              Coba 1-Click Demo 4 Role
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/verify/df-mou-9f81a2c4"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-900"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Lihat Halaman Verifikasi MoU
            </Link>
          </div>
        </div>

        <section className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Handshake,
              title: "Unified Deal Room",
              desc: "Negosiasi, deliverable, catatan revisi, dokumen, dan audit timeline dalam satu layar.",
            },
            {
              icon: CheckCircle2,
              title: "Timestamped Revisions",
              desc: "Campaign Manager tandai detik spesifik pada draft video; Creator resolve satu per satu.",
            },
            {
              icon: FileCheck2,
              title: "Verifiable MoU & QR",
              desc: "Penomoran otomatis, Terbilang Rupiah, dan halaman verifikasi publik anti-pemalsuan.",
            },
            {
              icon: Wallet,
              title: "Milestone-Gated Payout",
              desc: "Finance hanya mencairkan dana setelah seluruh deliverable terverifikasi tayang.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <Icon className="h-5 w-5 text-indigo-400" />
                <h2 className="mt-3 text-sm font-semibold">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
