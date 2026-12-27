"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Handshake,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { SessionUser } from "@/server/auth/session";
import type { UserRole } from "@/server/db/schema";
import { DEMO_VERIFY_PATH } from "@/lib/demo-constants";
import { DemoRoleSwitcher } from "./demo-role-switcher";

const ROLE_NAV: Record<
  UserRole,
  { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[]
> = {
  creator: [
    { href: "/creator", label: "Creator Overview", icon: LayoutDashboard },
    { href: "/deals/deal_1", label: "Active Deal Room", icon: Handshake },
    { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
  ],
  campaign_manager: [
    { href: "/manager", label: "Review Queue", icon: CheckCircle2 },
    { href: "/deals/deal_1", label: "Active Deal Room", icon: Handshake },
    { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
  ],
  brand_admin: [
    { href: "/brand", label: "Brand Campaigns", icon: Briefcase },
    { href: "/deals/deal_1", label: "Sample Deal Room", icon: Handshake },
    { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
  ],
  finance: [
    { href: "/finance", label: "Payout & Invoices", icon: Wallet },
    { href: "/deals/deal_2", label: "Ready Payout Deal", icon: FileCheck2 },
    { href: "/verify/df-mou-4e72b9d1", label: "Verify MoU (QR)", icon: ShieldCheck },
  ],
};

export function DashboardShell({
  user,
  title,
  subtitle,
  children,
}: {
  user: SessionUser;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = ROLE_NAV[user.role];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
                DF
              </span>
              <span className="text-lg tracking-tight">DealForge</span>
            </Link>
            <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 sm:inline">
              {user.organization}
            </span>
          </div>

          <DemoRoleSwitcher currentRole={user.role} />

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-xs text-slate-500 capitalize">
                {user.role.replace("_", " ")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </aside>

        <main className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
