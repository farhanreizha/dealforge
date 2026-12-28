"use client";

import { useState } from "react";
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
import { ROLE_LABELS } from "@/modules/auth/redirect";
import type { SessionUser } from "@/server/auth/token";
import type { UserRole } from "@/server/db/schema";
import { DEMO_VERIFY_PATH } from "@/lib/demo-constants";
import { DemoRoleSwitcher } from "./demo-role-switcher";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  matchPrefix?: boolean;
}

function getRoleNav(role: UserRole, activeDealHref?: string | null): NavItem[] {
  const creatorDealHref = activeDealHref ?? "/creator#deals";

  const map: Record<UserRole, NavItem[]> = {
    creator: [
      { href: "/creator", label: "Creator Overview", icon: LayoutDashboard },
      {
        href: creatorDealHref,
        label: activeDealHref ? "Active Deal Room" : "My Deals",
        icon: Handshake,
        matchPrefix: Boolean(activeDealHref),
      },
      { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
    ],
    campaign_manager: [
      { href: "/manager", label: "Review Queue", icon: CheckCircle2 },
      {
        href: activeDealHref ?? "/deals/deal_1",
        label: "Active Deal Room",
        icon: Handshake,
        matchPrefix: true,
      },
      { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
    ],
    brand_admin: [
      { href: "/brand", label: "Brand Campaigns", icon: Briefcase },
      {
        href: activeDealHref ?? "/deals/deal_1",
        label: "Sample Deal Room",
        icon: Handshake,
        matchPrefix: true,
      },
      { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
    ],
    finance: [
      { href: "/finance", label: "Payout & Invoices", icon: Wallet },
      {
        href: activeDealHref ?? "/deals/deal_2",
        label: "Ready Payout Deal",
        icon: FileCheck2,
        matchPrefix: true,
      },
      { href: DEMO_VERIFY_PATH, label: "Verify MoU (QR)", icon: ShieldCheck },
    ],
  };

  return map[role];
}

export function DashboardShell({
  user,
  title,
  subtitle,
  activeDealHref,
  children,
}: {
  user: SessionUser;
  title: string;
  subtitle: string;
  activeDealHref?: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const navItems = getRoleNav(user.role, activeDealHref);

  async function handleLogout() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        setSignOutError("Could not sign out. Please try again.");
        setSigningOut(false);
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      setSignOutError("Network error while signing out.");
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      <DemoRoleSwitcher currentRole={user.role} variant="bar" />

      <header className="border-b border-border bg-surface-elevated/95 backdrop-blur sm:sticky sm:top-0 sm:z-20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex min-h-11 items-center gap-2.5 font-display font-bold text-ink"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-band-ink font-display text-sm font-bold text-band-ink-foreground">
                DF
              </span>
              <span className="text-lg tracking-tight">DealForge</span>
            </Link>
            <span className="hidden rounded-md border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-ink-secondary sm:inline">
              {user.organization}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight text-ink">
                {user.name}
              </p>
              <p className="text-xs text-ink-muted">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
        {signOutError && (
          <div
            role="alert"
            className="border-t border-danger-border bg-danger-soft px-4 py-2 text-center text-xs font-medium text-danger"
          >
            {signOutError}
          </div>
        )}
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[224px_1fr]">
        <aside>
          <nav
            aria-label="Workspace navigation"
            className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.matchPrefix && pathname.startsWith("/deals/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-ink-secondary hover:bg-surface-elevated hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main id="main-content" className="min-w-0 space-y-8">
          <div className="border-b border-border pb-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
              {subtitle}
            </p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
