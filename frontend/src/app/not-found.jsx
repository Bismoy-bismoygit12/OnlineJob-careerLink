"use client";

import { usePathname } from "next/navigation";
import { homeFor, useAuth } from "../auth";
import { Navigate } from "../navigation";

// An address without a page goes to the nearest home
export default function NotFound() {
  const { user } = useAuth();
  const inAdmin = usePathname()?.startsWith("/admin");
  if (user === undefined) return null;
  return <Navigate to={inAdmin ? "/admin" : homeFor(user)} />;
}
