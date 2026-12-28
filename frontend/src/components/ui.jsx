import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, X } from "@phosphor-icons/react";
import { documentName } from "../lib";

const HUES = ["blue", "pink", "orange", "green", "violet", "teal"];
const hueFor = (text) => HUES[[...text].reduce((sum, c) => sum + c.charCodeAt(0), 0) % HUES.length];

export function Orb({ name = "?", image, size = 36 }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
  return (
    <span className={`orb ${hueFor(name)}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {image ? <img src={image} alt="" /> : initials}
    </span>
  );
}

export function Panel({ title, note, action, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <header className="panel-head">
          <h2>{title}</h2>
          {note && <p className="dim">{note}</p>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stats({ items }) {
  return (
    <dl className="stats">
      {items.map(({ label, value, note, tone }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="stat-value">{value}</dd>
          {note && <dd className={`stat-note ${tone ?? ""}`}>{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Segments({ label, options, value, onChange }) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

export const Empty = ({ title, children }) => (
  <div className="empty">
    <h2>{title}</h2>
    <p className="dim">{children}</p>
  </div>
);

export function Skills({ items }) {
  return (
    <ul className="skills">
      {items.map(({ name, has }) => (
        <li key={name} className={has ? "has" : ""}>
          {has && <Check weight="bold" aria-label="Has this skill:" />}
          {name}
        </li>
      ))}
    </ul>
  );
}

export const Status = ({ value }) => <span className={`status ${value.toLowerCase()}`}>{value}</span>;

// A side sheet built on <dialog>, so focus and Escape work natively
export function Sheet({ title, onClose, children, small = false }) {
  const ref = useRef(null);
  // A layout effect closes the dialog before it leaves the page, so focus returns to the button that opened it
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={small ? "sheet small" : "sheet"}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== ref.current) return; // from a sheet opened on top of this one
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="round" onClick={onClose} aria-label="Close"><X weight="bold" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmButton({ label, title, text, onConfirm, className = "btn danger", children }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={children ? label : undefined}>
        {children ?? label}
      </button>
      {open && (
        <Sheet small title={title} onClose={() => setOpen(false)}>
          <p>{text}</p>
          <div className="row end">
            <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn danger"
              disabled={busy}
              onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); setOpen(false); }}
            >
              {label}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

// fields: [{ name, label, type, options, ...input attributes }]
export function Form({ fields, values = {}, submitLabel, onSubmit, onCancel }) {
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(
      fields.map(({ name, type }) => [name, type === "checks" ? form.getAll(name) : form.get(name).trim()])
    );
    setBusy(true);
    await onSubmit(data);
    setBusy(false);
  }
  return (
    <form className="form" onSubmit={submit}>
      {fields.map((field) => <Field key={field.name} {...field} value={values[field.name]} />)}
      <div className="row end">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button className="btn primary" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}

export function Field({ name, label, type = "text", options, value, half, ...rest }) {
  if (type === "checks") return <Checks name={name} label={label} options={options} value={value} />;
  return (
    <label className={half ? "field half" : "field"}>
      {label}
      {type === "select" ? (
        <select name={name} defaultValue={value ?? options[0]} {...rest}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea name={name} defaultValue={value ?? ""} rows={5} {...rest} />
      ) : (
        <input name={name} type={type} defaultValue={value ?? ""} {...rest} />
      )}
    </label>
  );
}

function Checks({ name, label, options, value = [] }) {
  const [chosen, setChosen] = useState(value);
  const first = useRef(null);
  // The browser cannot require "at least one" of a group by itself.
  useEffect(() => first.current.setCustomValidity(chosen.length ? "" : "Choose at least one"), [chosen]);
  return (
    <fieldset className="checks">
      <legend>{label}</legend>
      {options.map((option, i) => (
        <label key={option}>
          <input
            ref={i === 0 ? first : undefined}
            type="checkbox"
            name={name}
            value={option}
            checked={chosen.includes(option)}
            onChange={(e) => setChosen(e.target.checked ? [...chosen, option] : chosen.filter((o) => o !== option))}
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}

// `documents` with a checkbox each. `chosen` is a list of their ids.
export function DocumentChecks({ documents, chosen, onChange }) {
  return (
    <fieldset className="checks">
      <legend>Documents for this company</legend>
      {documents.map((d) => (
        <label key={d._id}>
          <input type="checkbox" checked={chosen.includes(d._id)} onChange={(e) => onChange(e.target.checked ? [...chosen, d._id] : chosen.filter((id) => id !== d._id))} />
          {documentName(d)}
        </label>
      ))}
    </fieldset>
  );
}

export function FileButton({ label, accept, onPick }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={busy ? "btn file busy" : "btn file"}>
      {busy ? "Uploading" : label}
      <input
        type="file"
        accept={accept}
        disabled={busy}
        onChange={async (e) => {
          const [file] = e.target.files;
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          await onPick(file);
          setBusy(false);
        }}
      />
    </label>
  );
}
