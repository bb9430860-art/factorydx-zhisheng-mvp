"use client";

import { AuthProvider } from "@/stores/auth-store";

export function ClientAuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
