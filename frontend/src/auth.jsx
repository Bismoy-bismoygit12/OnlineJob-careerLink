"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { isSessionChange, SESSION_EXPIRED, session } from "./api";
import AuthFrame from "./components/AuthFrame";
import { AfterLogin, Navigate, ToLogin } from "./navigation";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = (user) =>
  ({ student: "/dashboard", company: "/company" })[user?.role] ?? "/login";

export function AuthProvider({ children }) {
  // undefined until the browser has looked: pages are built beforehand, when nobody is logged in yet
  const [user, setUser] = useState();
  useLayoutEffect(() => setUser(session.read()), []);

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

// The server enforces roles too; this only sends people to the right page. Without a role, everyone who is logged in may pass.
export function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (user === undefined) return null;
  if (!user) return <ToLogin />;
  return !role || user.role === role ? children : <Navigate to={homeFor(user)} />;
}

// For the pages before login. The form waits until it can be sent the right way, so a password never ends up in the address.
export function GuestOnly({ title, children }) {
  const { user } = useAuth();
  if (user === undefined) return <AuthFrame title={title} />;
  return user ? <AfterLogin home={homeFor(user)} /> : children;
}
