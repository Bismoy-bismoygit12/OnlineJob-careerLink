import { plural } from "../lib";

export function AreaChart({ points, unit }) {
  const top = Math.max(4, Math.ceil(Math.max(...points.map((p) => p.value)) / 4) * 4);
  const x = (i) => (i / (points.length - 1)) * 100;
  const y = (value) => 100 - (value / top) * 100;
  const line = points
    .map((p, i) => {
      if (i === 0) return `M0,${y(p.value)}`;
      const middle = (x(i - 1) + x(i)) / 2;
      return `C${middle},${y(points[i - 1].value)} ${middle},${y(p.value)} ${x(i)},${y(p.value)}`;
    })
    .join(" ");

  return (
    <div className="area">
      <div className="area-scale" aria-hidden="true">{[top, top / 2, 0].map((v) => <span key={v}>{v}</span>)}</div>
      <div className="area-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity=".04" />
            </linearGradient>
          </defs>
          {[0, 50, 100].map((v) => <line key={v} x1="0" x2="100" y1={v} y2={v} className="grid" />)}
          <path d={`${line} L100,100 L0,100 Z`} fill="url(#area-fill)" />
          <path d={line} className="area-line" />
        </svg>
        <ol className="area-points">
          {points.map((p, i) => (
            <li key={p.label} style={{ left: `${x(i)}%`, "--y": `${y(p.value)}%` }} data-edge={i < 2 ? "start" : i > points.length - 3 ? "end" : undefined}>
              <span className="area-tip">Week of {p.label}: {plural(p.value, unit)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="area-labels" aria-hidden="true">
        {points.filter((_, i) => i % 3 === 0).map((p) => <span key={p.label}>{p.label}</span>)}
        <span>Now</span>
      </div>
    </div>
  );
}

// Full bar is the total, the bright part is `bright` of it
export function SplitBars({ items, caption }) {
  const top = Math.max(1, ...items.map((i) => i.total));
  return (
    <figure className="bars">
      <ul>
        {items.map(({ label, total, bright }) => (
          <li key={label}>
            <strong>{bright} of {total}</strong>
            <div className="bar-space">
              <div className="bar-total" style={{ height: `${Math.max(3, (total / top) * 100)}%` }}>
                <div style={{ height: total ? `${(bright / total) * 100}%` : 0 }} />
              </div>
            </div>
            <span className="dim">{label}</span>
          </li>
        ))}
      </ul>
      <figcaption className="dim">{caption}</figcaption>
    </figure>
  );
}
