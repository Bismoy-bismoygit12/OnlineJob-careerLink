import { createContext, useContext, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { isSessionChange, SESSION_EXPIRED, session } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = (user) =>
  ({ student: "/dashboard", company: "/company" })[user?.role] ?? "/login";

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
    // Another tab logged in or out: this one follows, so it never shows one account and acts as another
    const follow = (event) => isSessionChange(event) && setUser(session.read());
    window.addEventListener(SESSION_EXPIRED, signOut);
    window.addEventListener("storage", follow);
    return () => {
      window.removeEventListener(SESSION_EXPIRED, signOut);
      window.removeEventListener("storage", follow);
    };
  }, []);

  return <AuthContext value={{ user, signIn, signOut }}>{children}</AuthContext>;
}

// The server enforces roles too; this only sends people to the right page.
export function RequireRole({ role }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return user.role === role ? <Outlet /> : <Navigate to={homeFor(user)} replace />;
}
