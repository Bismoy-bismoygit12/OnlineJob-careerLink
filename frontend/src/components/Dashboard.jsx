import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, CaretRight, CheckCircle, XCircle } from "@phosphor-icons/react";
import { byMonth, byWeek, plural } from "../lib";

const PERIODS = { weeks: { label: "Weekly", count: byWeek, columns: 7 }, months: { label: "Monthly", count: byMonth, columns: 10 } };

// The large card: a chart of `dates`, and three figures of which the middle one stands out
export function OverviewCard({ dates, unit, figures }) {
  const [period, setPeriod] = useState("weeks");
  const { count, columns } = PERIODS[period];
  const [choice, setChoice] = useState(null); // the newest, until one is pointed at
  const picked = choice ?? columns - 1;
  const points = count(dates, columns);
  const top = Math.max(4, ...points.map((p) => p.value));
  // Every column is equally wide, and its point sits in the middle
  const x = (i) => ((i + 0.5) / columns) * 100;
  const y = (value) => 88 - (value / top) * 66;
  const line = points
    .map((p, i) => {
      if (i === 0) return `M0,${y(p.value)} L${x(0)},${y(p.value)}`;
      const middle = (x(i - 1) + x(i)) / 2;
      return `C${middle},${y(points[i - 1].value)} ${middle},${y(p.value)} ${x(i)},${y(p.value)}`;
    })
    .join(" ") + ` L100,${y(points.at(-1).value)}`;

  return (
    <section className="overview">
      <div className="overview-chart">
        <header>
          <div><h2>Overview</h2><small>New {unit}s by {period === "weeks" ? "week" : "month"}</small></div>
          <select aria-label="Period" value={period} onChange={(e) => { setPeriod(e.target.value); setChoice(null); }}>
            {Object.entries(PERIODS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </header>
        <div className="overview-plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={`${line} L100,100 L0,100 Z`} className="overview-fill" />
            <path d={line} className="overview-line" />
          </svg>
          {points.map((p, i) => (
            <button
              key={p.label} type="button" aria-pressed={picked === i} style={{ "--n": y(p.value) / 100 }}
              aria-label={`${period === "weeks" ? "Week of " : ""}${p.label}: ${plural(p.value, unit)}`}
              data-edge={i >= columns / 2 ? "end" : undefined}
              onClick={() => setChoice(i)} onMouseEnter={() => setChoice(i)} onFocus={() => setChoice(i)}
            >
              <i />
              <span className="overview-tip"><strong>{p.value}</strong>{p.value === 1 ? unit : `${unit}s`}</span>
              <span className="overview-label">{p.label}</span>
            </button>
          ))}
        </div>
      </div>
      <dl className="overview-figures">
        {figures.map(({ label, value, note }) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd>{note && <dd className="overview-note">{note}</dd>}</div>
        ))}
      </dl>
    </section>
  );
}

// A coloured card that is one link. With a `value` it is the tall one.
export function Tile({ to, icon: Icon, title, label, value, note, second = false }) {
  return (
    <Link href={to} className={`tile-link ${second ? "second" : ""} ${value ? "tall" : ""}`}>
      <span className="tile-top"><span className="tile-icon"><Icon weight="duotone" aria-hidden="true" /></span><strong>{title}</strong></span>
      {value && (
        <span className="tile-body">
          <span><small>{label}</small><b>{value}</b><small>{note}</small></span>
          <CaretRight weight="bold" aria-hidden="true" />
        </span>
      )}
      {value && (
        // Only decoration, it shows no numbers
        <svg className="tile-hills" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,82 C30,80 40,60 62,62 S96,76 112,54 S140,34 158,38 S184,20 200,6 V90 H0 Z" />
        </svg>
      )}
    </Link>
  );
}

// A card whose icon stands out over its top edge, with a progress bar
export function ProgressCard({ to, icon: Icon, title, note, label, part, whole, unit, tag }) {
  const share = whole ? Math.round((part / whole) * 100) : 0;
  return (
    <Link href={to} className="progress-card">
      <span className="progress-icon"><Icon weight="duotone" aria-hidden="true" /></span>
      <strong className="progress-title">{title}</strong>
      <span className="dim">{note}</span>
      <span className="progress-row"><strong>{label}</strong><strong>{share}%</strong></span>
      <span className="progress-bar" aria-hidden="true"><i style={{ width: `${share}%` }} /></span>
      <span className="progress-row"><small>{part} of {plural(whole, unit)}</small>{tag && <span className="tag">{tag}</span>}</span>
    </Link>
  );
}

// tabs: [[label, items]], each item { id, to, mark, title, text, time }
export function FeedPanel({ title, to, icon: Icon, tabs, empty }) {
  const [tab, setTab] = useState(0);
  const items = tabs[tab][1].slice(0, 5);
  return (
    <section>
      <SideHead title={title} to={to} icon={Icon} />
      <div className="segments" role="group" aria-label={title}>
        {tabs.map(([label], i) => <button key={label} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>{label}</button>)}
      </div>
      {items.length ? (
        <ul className="feed">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.to}>
                {item.mark}
                <span><strong>{item.title}</strong><small>{item.text}</small><small>{item.time}</small></span>
                <CaretRight weight="bold" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="dim">{empty}</p>}
    </section>
  );
}

// The icon of a notification, green for good news
export function NoticeIcon({ type }) {
  const good = ["application_approved", "interview_set"].includes(type);
  const Icon = type.startsWith("interview") ? CalendarCheck : good ? CheckCircle : XCircle;
  return <span className={`feed-icon ${good ? "good" : "bad"}`}><Icon weight="duotone" aria-hidden="true" /></span>;
}

export const SideHead = ({ title, to, icon: Icon }) => (
  <header className="side-head"><Icon weight="duotone" aria-hidden="true" /><h2>{title}</h2><Link href={to}>View all</Link></header>
);

// Parts of one whole as a ring. parts: [{ label, value, mark }], mark being a status
export function RingPanel({ title, parts, center }) {
  const whole = parts.reduce((sum, p) => sum + p.value, 0);
  let start = 0;
  return (
    <section className="panel">
      <h3>{title}</h3>
      <div className="ring">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <circle cx="21" cy="21" r="16" className="ring-track" />
          {parts.filter((p) => p.value).map(({ label, value, mark }) => {
            const share = (value / whole) * 100;
            const offset = -start;
            start += share;
            // A sliver is left open between two parts
            return <circle key={label} cx="21" cy="21" r="16" pathLength="100" className={`ring-part ${mark}`} strokeDasharray={`${share < 100 ? Math.max(0.5, share - 1.5) : 100} 100`} strokeDashoffset={offset} />;
          })}
        </svg>
        <p><strong>{center[0]}</strong><small>{center[1]}</small></p>
      </div>
      <ul className="legend">
        {parts.map(({ label, value, mark }) => <li key={label}><i className={`mark ${mark}`} />{label}<strong>{value}</strong></li>)}
      </ul>
    </section>
  );
}

// items: [{ label, value }], each compared with `whole`
export function RowsPanel({ title, items, whole, note }) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      <ul className="rows">
        {items.map(({ label, value }) => (
          <li key={label}>
            <span>{label}</span><strong>{value}</strong>
            <span className="progress-bar" aria-hidden="true"><i style={{ width: `${whole ? (value / whole) * 100 : 0}%` }} /></span>
          </li>
        ))}
      </ul>
      <p className="dim">{note}</p>
    </section>
  );
}
