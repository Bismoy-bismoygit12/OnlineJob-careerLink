"use client";

import { useAuth } from "../../auth";
import Shell from "../../components/Shell";
import AdminLogin from "./AdminLogin";

// The admin logs in on the address they opened
export default function AdminGate({ children }) {
  const { user } = useAuth();
  if (user === undefined) return null;
  return user ? <Shell role="admin">{children}</Shell> : <AdminLogin />;
}
