import {
  useState,
  useEffect,
  useCallback
} from "react";

import { authApi } from "../api/auth.api";
import { setAccessToken } from "../api/axios";
import { AuthContext } from "./authContextInstance";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener("verifylog:unauthorized", logout);
    return () => {
      window.removeEventListener("verifylog:unauthorized", logout);
    };
  }, [logout]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setAccessToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (credentials) => {
    const data = await authApi.register(credentials);
    setAccessToken(data.token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
