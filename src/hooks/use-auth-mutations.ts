"use client";

import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";
import type { SessionUser } from "@/server/auth/token";
import type { UserRole } from "@/server/db/schema";

export interface AuthResponsePayload {
  ok: true;
  redirectTo: string;
  user: SessionUser;
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: (payload: {
      email: string;
      password: string;
      next?: string | null;
    }) =>
      apiRequest<AuthResponsePayload>("/api/auth/login", {
        method: "POST",
        body: {
          email: payload.email,
          password: payload.password,
          next: payload.next ?? undefined,
        },
      }),
  });
}

export function useDemoSwitchMutation() {
  return useMutation({
    mutationFn: (payload: { role: UserRole; next?: string | null }) =>
      apiRequest<AuthResponsePayload>("/api/auth/demo-switch", {
        method: "POST",
        body: {
          role: payload.role,
          next: payload.next ?? undefined,
        },
      }),
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: () =>
      apiRequest<{ ok: true }>("/api/auth/logout", {
        method: "POST",
      }),
  });
}
