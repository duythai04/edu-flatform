import { createContext, useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";

import { queryClient } from "../config/queryClient";

export const AuthContext = createContext();

function extractUserFromToken(token) {
  if (!token) return null;

  try {
    const decoded = jwtDecode(token);

    if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
      return null;
    }

    const id =
      decoded[
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"
      ] || decoded.sub;

    if (!id) return null;

    return {
      id,
      email:
        decoded[
          "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"
        ] || decoded.email,
      role:
        decoded[
          "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
        ] || decoded.role,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

function readSession() {
  const token = localStorage.getItem("token");
  const extracted = extractUserFromToken(token);

  if (!extracted) {
    return { token: null, user: null };
  }

  return {
    token,
    user: {
      ...extracted,
      fullName: localStorage.getItem("user_name") || "",
      role: extracted.role || localStorage.getItem("user_role") || "",
    },
  };
}

function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("user_name");
  localStorage.removeItem("user_role");
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const { token, user } = session;

  useEffect(() => {
    function syncSession() {
      const next = readSession();

      if (next.token !== token) {
        queryClient.clear();
      }

      setSession(next);
    }

    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener("storage", syncSession);
    };
  }, [token]);

  useEffect(() => {
    if (!user?.exp) return;

    const remaining = user.exp * 1000 - Date.now();

    const timer = window.setTimeout(
      () => {
        clearSession();
        queryClient.clear();
        setSession({ token: null, user: null });
      },
      Math.max(0, remaining),
    );

    return () => window.clearTimeout(timer);
  }, [user?.exp]);

  const getToken = () => token;

  const login = (newToken, userData = {}) => {
    const extracted = extractUserFromToken(newToken);

    if (!extracted) {
      clearSession();
      queryClient.clear();
      setSession({ token: null, user: null });
      return false;
    }

    const nextUser = {
      ...extracted,
      fullName: userData.fullName || localStorage.getItem("user_name") || "",
      role: extracted.role || userData.role || "",
    };

    queryClient.clear();

    localStorage.setItem("user", JSON.stringify(nextUser));
    localStorage.setItem("user_name", nextUser.fullName);
    localStorage.setItem("user_role", nextUser.role);
    localStorage.setItem("token", newToken);

    setSession({
      token: newToken,
      user: nextUser,
    });

    return true;
  };

  const logout = () => {
    clearSession();
    queryClient.clear();

    setSession({
      token: null,
      user: null,
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, getToken, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
