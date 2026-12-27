"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import type { UserRole } from "@/server/db/schema";

const ROLES: { role: UserRole; label: string }[] = [
  { role: "creator", label: "Creator" },
  { role: "campaign_manager", label: "Manager" },
  { role: "brand_admin", label: "Brand Admin" },
  { role: "finance", label: "Finance" },
];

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
      const data = await res.json();
      if (res.ok && data.redirectTo) {
        router.push(data.redirectTo);
        router.refresh();
      }
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5">
      <span className="inline-flex items-center gap-1 pr-1 text-xs font-semibold text-indigo-700">
        <Sparkles className="h-3.5 w-3.5" />
        Demo Switch:
      </span>
      {ROLES.map((item) => {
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
            {loadingRole === item.role ? "..." : item.label}
          </button>
        );
      })}
    </div>
  );
}
