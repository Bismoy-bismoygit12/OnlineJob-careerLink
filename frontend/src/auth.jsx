import { createContext, useContext, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { SESSION_EXPIRED, session } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = (user) =>
  ({ student: "/jobs", company: "/company", admin: "/admin" })[user?.role] ?? "/login";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(session.read);

  const signIn = ({ token, user }) => {
    session.save(token, user);
    setUser(user);
  };
  const signOut = () => {
    session.clear();
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED, signOut);
    return () => window.removeEventListener(SESSION_EXPIRED, signOut);
  }, []);

  return <AuthContext value={{ user, signIn, signOut }}>{children}</AuthContext>;
}

// The server enforces roles too; this only sends people to the right page.
export function RequireRole({ role }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to={role === "admin" ? "/admin/login" : "/login"} state={{ from: location }} replace />;
  }
  return user.role === role ? <Outlet /> : <Navigate to={homeFor(user)} replace />;
}
