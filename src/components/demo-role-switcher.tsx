"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { DEMO_ROLE_ACCOUNTS } from "@/lib/demo-constants";
import type { UserRole } from "@/server/db/schema";

export function DemoRoleSwitcher({ currentRole }: { currentRole?: UserRole }) {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return null;
  }

  async function handleSwitch(role: UserRole) {
    setLoadingRole(role);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.redirectTo) {
        router.push(data.redirectTo);
        router.refresh();
      }
    } catch {
      // Ignore network errors cleanly; user remains on current workspace
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5">
      <span className="inline-flex items-center gap-1 pr-1 text-xs font-semibold text-indigo-700">
        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
        Demo Switch:
      </span>
      {DEMO_ROLE_ACCOUNTS.map((item) => {
        const active = item.role === currentRole;
        return (
          <button
            key={item.role}
            type="button"
            disabled={loadingRole !== null}
            onClick={() => handleSwitch(item.role)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              active
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-700 hover:bg-indigo-100"
            }`}
          >
            {loadingRole === item.role ? "..." : item.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
