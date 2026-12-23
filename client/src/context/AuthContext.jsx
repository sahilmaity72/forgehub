import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { TOKEN_KEY } from "../services/api";
import {
  getMe,
  login as loginRequest,
  register as registerRequest,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // Start in loading mode only if there is a saved token to verify.
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  // On app start, verify any saved token with GET /api/auth/me.
  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!savedToken) return;

    let isActive = true;

    async function restoreSession() {
      try {
        const profile = await getMe();
        if (isActive) {
          setUser(profile);
        }
      } catch (err) {
        // Clear token on 401 OR account suspension (403 ACCOUNT_SUSPENDED)
        // so suspended users are never stuck with a dead token in localStorage.
        const isSuspended =
          err?.response?.status === 403 &&
          err?.response?.data?.code === "ACCOUNT_SUSPENDED";
        if (err?.response?.status === 401 || isSuspended) {
          localStorage.removeItem(TOKEN_KEY);
          if (isActive) {
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isActive = false;
    };
  }, []);

  async function saveSessionAndFetchProfile(authData) {
    // Save the JWT first so Axios attaches it to the getMe() request below.
    localStorage.setItem(TOKEN_KEY, authData.token);

    let profile;
    try {
      // login/register omit role and createdAt, so fetch the full profile.
      profile = await getMe();
    } catch {
      profile = {
        _id: authData._id,
        name: authData.name,
        username: authData.username || "",
        email: authData.email,
        emailVerified: Boolean(authData.emailVerified),
      };
    }

    setToken(authData.token);
    setUser(profile);
    return profile;
  }

  async function register(formData) {
    const data = await registerRequest(formData);
    return saveSessionAndFetchProfile(data);
  }

  async function login(credentials) {
    const data = await loginRequest(credentials);
    return saveSessionAndFetchProfile(data);
  }

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((partialUser) => {
    setUser((prev) => (prev ? { ...prev, ...partialUser } : partialUser));
  }, []);

  // Updates both localStorage and React state so SocketContext reconnects
  // immediately with the fresh JWT after a password change.
  const updateToken = useCallback((nextToken) => {
    if (!nextToken) return;
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
  }, []);

  const value = {
    user,
    token,
    loading,
    register,
    login,
    logout,
    updateUser,
    updateToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
