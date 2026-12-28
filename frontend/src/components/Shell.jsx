import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import {
  Bell, Briefcase, Buildings, ChartBar, EnvelopeSimple, FileText, Kanban, Moon, SignOut, Sparkle, SquaresFour, Sun, UserCircle, Users, VideoCamera,
} from "@phosphor-icons/react";
import { useAuth } from "../auth";
import { DataProvider, useData } from "../data";
import { byStatus, studentName } from "../lib";
import { LogoMark, LogoName } from "./Logo";
import { Orb } from "./ui";

// The first page of each role is its home
const NAV = {
  student: [
    { to: "/jobs", label: "Jobs", icon: Briefcase },
    { to: "/applications", label: "Applications", icon: Kanban },
    { to: "/profile", label: "Profile", icon: UserCircle },
    { to: "/resume", label: "Resume", icon: FileText },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: (d) => d.notifications.filter((n) => !n.isRead).length },
  ],
  company: [
    { to: "/company", label: "Overview", icon: SquaresFour },
    { to: "/company/applicants", label: "Applicants", icon: Kanban, badge: (d) => byStatus(d.applications, "Pending").length },
    { to: "/company/jobs", label: "Jobs", icon: Briefcase },
    { to: "/company/profile", label: "Company", icon: Buildings },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: ChartBar },
    { to: "/admin/companies", label: "Companies", icon: Buildings, badge: (d) => d.companies.filter((c) => c.isActive && !c.isApproved).length },
    { to: "/admin/applicants", label: "Applicants", icon: Users },
    { to: "/admin/email", label: "Email", icon: EnvelopeSimple },
    { to: "/admin/ai", label: "AI", icon: Sparkle },
    { to: "/admin/video", label: "Video", icon: VideoCamera },
  ],
};

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("careerlink_theme", theme);
  }, [theme]);
  return [theme, () => setTheme(theme === "dark" ? "light" : "dark")];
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

export default function Shell({ role }) {
  const { user } = useAuth();
  return (
    // The key drops what was loaded when another tab logs in as someone else
    <DataProvider key={user.id} role={role}>
      <Frame role={role} />
    </DataProvider>
  );
}

function Frame({ role }) {
  const data = useData();
  const { pathname } = useLocation();
  const items = NAV[role].map((item) => ({ ...item, count: data.ready && item.badge ? item.badge(data) : 0 }));
  const current = [...items].sort((a, b) => b.to.length - a.to.length).find((i) => pathname.startsWith(i.to));

  useEffect(() => {
    document.title = `${current?.label ?? "Home"} - CareerLink`;
  }, [current?.label]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Bar role={role} items={items} />
      <div className="desk">
        <Rail items={items} />
        <main className="page" key={pathname}>
          <header className={current === items[0] ? "page-head home-head" : "page-head"}>
            <h1>{current?.label}</h1>
            <NextUp role={role} />
          </header>
          {data.ready ? (
            <Outlet />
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
      <Dock items={items} />
    </>
  );
}

function Bar({ role, items }) {
  const { user, signOut } = useAuth();
  const { profile } = useData();
  const name = role === "company" ? profile?.companyName : role === "student" ? studentName(profile, user.email) : user.email;
  const image = role === "company" ? profile?.logo : profile?.personalDetails?.profileImage;
  const orb = <Orb name={name ?? user.email} image={image} size={42} />;
  return (
    <header className="bar">
      <Link className="logo" to={items[0].to}><LogoMark /><LogoName /></Link>
      <div className="bar-actions">
        <ThemeButton />
        <button type="button" className="round only-small" onClick={signOut} aria-label="Log out"><SignOut weight="bold" /></button>
        {role === "admin" ? orb : <Link to={role === "company" ? "/company/profile" : "/profile"} aria-label="Your profile">{orb}</Link>}
      </div>
    </header>
  );
}

// Opens to show its labels when pointed at. Hidden on phones, where the dock is the menu.
function Rail({ items }) {
  const { signOut } = useAuth();
  return (
    <nav className="rail" aria-label="Main">
      {items.map(({ to, label, icon: Icon, count }) => (
        <NavLink key={to} to={to} end={to === items[0].to}>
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
        <NavLink key={to} to={to} end={to === items[0].to} className="dock-item">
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
    <Link to={next.to} className="next-up">
      <Orb name={next.name} image={next.image} size={42} />
      <span><strong>{next.title}</strong><small>{next.text}</small></span>
    </Link>
  );
}
