"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, Briefcase, Buildings, ChartBar, EnvelopeSimple, FileText, Kanban, MagnifyingGlass, Moon, SignOut, Sparkle, SquaresFour, Sun, UserCircle, Users, VideoCamera,
} from "@phosphor-icons/react";
import { useAuth } from "../auth";
import { DataProvider, useData } from "../data";
import { byStatus, studentName } from "../lib";
import { NavLink } from "../navigation";
import { LogoMark, LogoName } from "./Logo";
import { Orb } from "./ui";

// The first page of each role is its home. On phones the picture on top opens the profile, so the dock leaves it out.
const NAV = {
  student: [
    { to: "/dashboard", label: "Dashboard", icon: SquaresFour },
    { to: "/jobs", label: "Jobs", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: Kanban },
    { to: "/profile", label: "Profile", icon: UserCircle, dock: false },
    { to: "/resume", label: "Resume", icon: FileText },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: (d) => d.notifications.filter((n) => !n.isRead).length },
  ],
  company: [
    { to: "/company", label: "Dashboard", icon: SquaresFour },
    { to: "/company/applicants", label: "Applicants", icon: Kanban, badge: (d) => byStatus(d.applications, "Pending").length },
    { to: "/company/jobs", label: "Jobs", icon: Briefcase },
    { to: "/company/profile", label: "Company", icon: Buildings },
  ],
  admin: [
    { to: "/admin", label: "Dashboard", icon: ChartBar },
    { to: "/admin/companies", label: "Companies", icon: Buildings, badge: (d) => d.companies.filter((c) => c.isActive && !c.isApproved).length },
    { to: "/admin/applicants", label: "Applicants", icon: Users },
    { to: "/admin/email", label: "Email", icon: EnvelopeSimple },
    { to: "/admin/ai", label: "AI", icon: Sparkle },
    { to: "/admin/video", label: "Video", icon: VideoCamera },
  ],
};

function useTheme() {
  const [theme, setTheme] = useState("light");
  useEffect(() => setTheme(document.documentElement.dataset.theme), []); // set by public/start.js
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("careerlink_theme", next);
    setTheme(next);
  };
  return [theme, toggle];
}

export function ThemeButton() {
  const [theme, toggle] = useTheme();
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button type="button" className="round" onClick={toggle} aria-label={label} title={label}>
      {theme === "dark" ? <Sun weight="fill" /> : <Moon weight="fill" />}
    </button>
  );
}

// The frame around every page after login. It stays while the pages inside it change.
export default function Shell({ role, children }) {
  const { user } = useAuth();
  return (
    // The key drops what was loaded when another tab logs in as someone else
    <DataProvider key={user.id} role={role}>
      <Frame role={role}>{children}</Frame>
    </DataProvider>
  );
}

function Frame({ role, children }) {
  const data = useData();
  const pathname = usePathname();
  const items = NAV[role].map((item) => ({ ...item, count: data.ready && item.badge ? item.badge(data) : 0 }));
  const current = [...items].sort((a, b) => b.to.length - a.to.length).find((i) => pathname.startsWith(i.to));

  return (
    <div className="desk">
      <div className="window">
        <Rail items={items} />
        <main className="page" key={pathname}>
          <Header role={role} page={current} home={current === items[0]} />
          {data.ready ? (
            children
          ) : data.error ? (
            <div className="empty">
              <h2>This page did not load</h2>
              <p className="dim">{data.error}</p>
              <button className="btn" onClick={data.load}>Try again</button>
            </div>
          ) : (
            <p className="dim loading">Loading</p>
          )}
        </main>
      </div>
      <Dock items={items.filter((i) => i.dock !== false)} />
    </div>
  );
}

function Header({ role, page, home }) {
  const { user, signOut } = useAuth();
  const { profile } = useData();
  const name = role === "company" ? profile?.companyName : role === "student" ? studentName(profile, user.email) : user.email;
  const image = role === "company" ? profile?.logo : profile?.personalDetails?.profileImage;
  const orb = <Orb name={name ?? user.email} image={image} size={44} />;
  return (
    <header className="page-head">
      <div>
        <p className="logo"><LogoName /></p>
        <h1>{page?.label}</h1>
      </div>
      {/* The dashboard has its own list of what is waiting */}
      {home && role !== "admin" ? <Search {...SEARCH[role]} /> : <NextUp role={role} />}
      <div className="head-actions">
        <ThemeButton />
        <button type="button" className="round only-small" onClick={signOut} aria-label="Log out"><SignOut weight="bold" /></button>
        {role === "admin" ? orb : <Link href={role === "company" ? "/company/profile" : "/profile"} aria-label="Your profile">{orb}</Link>}
      </div>
    </header>
  );
}

const SEARCH = { student: { to: "/jobs", label: "Search jobs" }, company: { to: "/company/applicants", label: "Search applicants" } };

function Search({ to, label }) {
  const router = useRouter();
  function submit(event) {
    event.preventDefault();
    router.push(`${to}?search=${encodeURIComponent(new FormData(event.currentTarget).get("search").trim())}`);
  }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <MagnifyingGlass weight="bold" aria-hidden="true" />
      <input type="search" name="search" placeholder={label} aria-label={label} />
    </form>
  );
}

// Opens to show its labels when pointed at. On phones the dock takes its place.
function Rail({ items }) {
  const { signOut } = useAuth();
  return (
    <nav className="rail" aria-label="Main">
      <Link className="rail-logo" href={items[0].to} aria-label="CareerLink">
        <span className="rail-icon"><LogoMark /></span>
        <span className="rail-label"><LogoName /></span>
      </Link>
      {items.map(({ to, label, icon: Icon, count }) => (
        <NavLink key={to} href={to}>
          <span className="rail-icon"><Icon weight="fill" />{count > 0 && <i className="dot" />}</span>
          <span className="rail-label">{label}</span>
          {count > 0 && <span className="count" aria-label={`${count} new`}>{count}</span>}
        </NavLink>
      ))}
      <button type="button" className="rail-end" onClick={signOut}>
        <span className="rail-icon"><SignOut weight="bold" /></span>
        <span className="rail-label">Log out</span>
      </button>
    </nav>
  );
}

function Dock({ items }) {
  return (
    <nav className="dock" aria-label="Quick access">
      {items.map(({ to, label, icon: Icon, count }) => (
        <NavLink key={to} href={to} className="dock-item">
          <span className="dock-icon"><Icon weight="fill" /></span>
          {count > 0 && <span className="dock-count" aria-label={`${count} new`}>{count}</span>}
          <span className="dock-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

// The one thing most worth opening right now
function NextUp({ role }) {
  const data = useData();
  if (!data.ready) return null;
  let next = null;
  if (role === "student") {
    const unread = data.notifications.find((n) => !n.isRead);
    const title = unread?.type.startsWith("interview") ? "Interview" : "New answer";
    if (unread) next = { to: "/notifications", title, text: unread.message, name: title };
  } else if (role === "company") {
    const waiting = byStatus(data.applications, "Pending").at(-1);
    if (waiting) {
      const name = studentName(waiting.studentId, waiting.studentId?.userId?.email);
      next = { to: `/company/applicants?open=${waiting._id}`, title: name, text: `Waiting on ${waiting.jobId?.title}`, name, image: waiting.studentId?.personalDetails?.profileImage };
    }
  } else {
    const waiting = data.companies.filter((c) => c.isActive && !c.isApproved).at(-1);
    if (waiting) next = { to: "/admin/companies", title: waiting.profile?.companyName ?? waiting.email, text: "Waiting for approval", name: waiting.profile?.companyName, image: waiting.profile?.logo };
  }
  if (!next) return null;
  return (
    <Link href={next.to} className="next-up">
      <Orb name={next.name} image={next.image} size={42} />
      <span><strong>{next.title}</strong><small>{next.text}</small></span>
    </Link>
  );
}
