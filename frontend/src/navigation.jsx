"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

// Sends the visitor to another page as soon as it is rendered
export function Navigate({ to }) {
  const router = useRouter();
  useEffect(() => router.replace(to), [router, to]);
  return null;
}

// A link that is marked while its own page is open
export function NavLink({ href, className = "", ...props }) {
  const here = usePathname() === href;
  return <Link href={href} className={here ? `${className} active` : className} aria-current={here ? "page" : undefined} {...props} />;
}

// The part of the address after "?". Setting it changes nothing else, so it needs no page load.
export function useQuery() {
  const params = useSearchParams();
  const setQuery = (values) => {
    const query = new URLSearchParams(values).toString();
    window.history.replaceState(null, "", location.pathname + (query && `?${query}`));
  };
  return [params, setQuery];
}

// To the login, remembering the page someone wanted
export function ToLogin() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return <Navigate to={`/login?next=${encodeURIComponent(pathname + (query && `?${query}`))}`} />;
}

// After the login, to that page or else `home`. Only addresses on this site count: anyone can write a link with ?next=
export function AfterLogin({ home }) {
  const next = useSearchParams().get("next");
  if (!next || !URL.canParse(next, location.origin)) return <Navigate to={home} />;
  const { origin, pathname, search } = new URL(next, location.origin);
  const here = origin === location.origin && !pathname.startsWith("//");
  return <Navigate to={here ? pathname + search : home} />;
}
