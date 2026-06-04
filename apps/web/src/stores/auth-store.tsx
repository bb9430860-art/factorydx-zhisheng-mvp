"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { api } from "@/lib/api-client";

interface User {
  id: string;
  name: string;
  phone: string;
  loginId: string;
  status: string;
  avatar?: string;
}

interface Role {
  code: string;
  name: string;
}

export interface MenuNode {
  id: string;
  parentId: string | null;
  name: string;
  path: string | null;
  icon: string | null;
  sortOrder: number;
  children?: MenuNode[];
}

interface AuthState {
  user: User | null;
  roles: Role[];
  permissions: string[];
  menus: MenuNode[];
  isAuthenticated: boolean;
}

interface AuthContextValue extends AuthState {
  login: (loginId: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    roles: [],
    permissions: [],
    menus: [],
    isAuthenticated: false,
  });

  const login = useCallback(async (loginId: string, password: string) => {
    const result = await api.post<{ accessToken: string }>("/auth/login", {
      loginId,
      password,
    });
    localStorage.setItem("accessToken", result.accessToken);

    const me = await api.get<{
      user: User;
      roles: Role[];
      permissions: string[];
      menus: MenuNode[];
    }>("/auth/me");

    setState({
      user: me.user,
      roles: me.roles,
      permissions: me.permissions,
      menus: me.menus,
      isAuthenticated: true,
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    setState({
      user: null,
      roles: [],
      permissions: [],
      menus: [],
      isAuthenticated: false,
    });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
