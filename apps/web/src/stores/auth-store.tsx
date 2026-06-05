"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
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
  authRestoring: boolean;
  isAuthReady: boolean;
}

interface AuthContextValue extends AuthState {
  login: (loginId: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

type MeResponse = {
  user: User;
  roles: Role[];
  permissions: string[];
  menus: MenuNode[];
};

const emptyAuthState = {
  user: null,
  roles: [],
  permissions: [],
  menus: [],
  isAuthenticated: false,
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const restoreStartedRef = useRef(false);
  const [state, setState] = useState<AuthState>({
    ...emptyAuthState,
    authRestoring: true,
    isAuthReady: false,
  });

  const applyMe = useCallback((me: MeResponse) => {
    setState({
      user: me.user,
      roles: me.roles,
      permissions: me.permissions,
      menus: me.menus,
      isAuthenticated: true,
      authRestoring: false,
      isAuthReady: true,
    });
  }, []);

  useEffect(() => {
    if (restoreStartedRef.current) return;
    restoreStartedRef.current = true;

    const token = localStorage.getItem("accessToken");
    if (!token) {
      setState({
        ...emptyAuthState,
        authRestoring: false,
        isAuthReady: true,
      });
      return;
    }

    let cancelled = false;
    const restore = async () => {
      try {
        const me = await api.get<MeResponse>("/auth/me");
        if (!cancelled) {
          applyMe(me);
        }
      } catch {
        localStorage.removeItem("accessToken");
        if (!cancelled) {
          setState({
            ...emptyAuthState,
            authRestoring: false,
            isAuthReady: true,
          });
        }
      }
    };

    void restore();

    return () => {
      cancelled = true;
    };
  }, [applyMe]);

  const login = useCallback(async (loginId: string, password: string) => {
    const result = await api.post<{ accessToken: string }>("/auth/login", {
      loginId,
      password,
    });
    localStorage.setItem("accessToken", result.accessToken);

    const me = await api.get<MeResponse>("/auth/me");
    applyMe(me);
  }, [applyMe]);

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    setState({
      ...emptyAuthState,
      authRestoring: false,
      isAuthReady: true,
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
