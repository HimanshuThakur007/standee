import React, { createContext, useContext, useState, useEffect } from "react";
import { API_BASE } from "../services/api.js";

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  roleId?: string;
  roleCode?: string;
  roleName: string;
  role?: string;
  level?: number;
  levelName?: string;
  levelDescription?: string;
  badgeColor?: string;
  companyCode?: string | null;
  licenseStatus?: string;
  allowedMenus: string[];
  isSuperAdmin?: boolean;
  isAdmin?: boolean;
  isActive: boolean;
  status?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string, companyCode?: string) => Promise<void>;
  logout: () => void;
  hasMenuAccess: (menuKey: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("standee_token");
    const savedUser = localStorage.getItem("standee_user");

    if (savedToken && savedUser) {
      // Authoritatively validate the stored session against backend
      fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Session invalid");
          return res.json();
        })
        .then((freshUser) => {
          setToken(savedToken);
          setUser(freshUser);
          localStorage.setItem("standee_user", JSON.stringify(freshUser));
        })
        .catch((err) => {
          console.warn("Invalid or expired session, clearing authentication:", err.message);
          localStorage.removeItem("standee_token");
          localStorage.removeItem("standee_user");
          setToken(null);
          setUser(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      localStorage.removeItem("standee_token");
      localStorage.removeItem("standee_user");
      setToken(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  const login = async (username: string, password: string, companyCode?: string) => {
    // Clear any previous session state before authenticating
    localStorage.removeItem("standee_user");
    localStorage.removeItem("standee_token");
    setUser(null);
    setToken(null);

    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, companyCode }),
    });

    const data = await res.json();
    if (!res.ok) {
      // Guarantee that on any failed credential check, state & storage remain purged
      setUser(null);
      setToken(null);
      localStorage.removeItem("standee_user");
      localStorage.removeItem("standee_token");
      throw new Error(data.error || "Invalid username or password");
    }

    console.log("Login successful:", data);
    setUser(data.user);
    setToken(data.token);
    localStorage.setItem("standee_user", JSON.stringify(data.user));
    localStorage.setItem("standee_token", data.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("standee_user");
    localStorage.removeItem("standee_token");
  };

  const hasMenuAccess = (menuKey: string): boolean => {
    if (!user) return false;
    // Main Super Admin gets full access across all menus
    if (user.isSuperAdmin || user.roleCode === "SUPER_ADMIN") {
      return true;
    }
    // All other roles (Dealer, Customer, Manager, Operator) strictly follow their allowedMenus array from Database
    return (
      Array.isArray(user.allowedMenus) &&
      user.allowedMenus.includes(menuKey.toLowerCase())
    );
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, logout, hasMenuAccess }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
