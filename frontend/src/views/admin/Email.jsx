"use client";

import { useState } from "react";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { admin } from "../../api";
import { useAuth } from "../../auth";
import { ConfirmButton, Empty, Form, Orb, Panel, Sheet } from "../../components/ui";
import { useData } from "../../data";
import { timeAgo } from "../../lib";

export default function Email() {
  const { email, act } = useData();
  const { user } = useAuth();
  const [editing, setEditing] = useState(null); // a provider, or {} for a new one
  const [testing, setTesting] = useState(null);
  const { providers, types } = email;
  const labelOf = (provider) => types.find((t) => t.id === provider.type)?.label ?? provider.type;

  return (
    <>
      <div className="tools">
        <button className="btn primary" onClick={() => setEditing({})}><Plus weight="bold" aria-hidden="true" />Add provider</button>
        {providers.length > 0 && !providers.some((p) => p.isActive) && <p className="bad-text">No provider is in use, so no email can be sent.</p>}
      </div>

      {providers.length ? (
        <Panel>
          <ul className="entries">
            {providers.map((p) => (
              <li key={p._id}>
                <Orb name={labelOf(p)} />
                <div>
                  <strong>{p.name}</strong> {p.isActive && <span className="status approved">In use</span>}
                  <p className="dim">{labelOf(p)}, sends as {p.fromName}, {p.fromEmail}</p>
                  {p.needsKey ? <p className="bad-text">The saved key cannot be read any more. Edit this provider and enter it again.</p>
                    : p.lastError ? <p className="bad-text">Last email failed {timeAgo(p.lastUsedAt)}: {p.lastError}</p>
                    : p.lastUsedAt && <p className="dim">Last email sent {timeAgo(p.lastUsedAt)}</p>}
                </div>
                {!p.isActive && <button className="btn" onClick={() => act(() => admin.activateProvider(p._id), `${p.name} is now in use`)}>Use this</button>}
                <button className="btn" onClick={() => setTesting(p)}>Send test</button>
                <button className="round" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><PencilSimple weight="fill" /></button>
                <ConfirmButton
                  className="round" label="Delete provider" title={`Delete ${p.name}?`}
                  text={p.isActive ? "This provider is in use. No email can be sent until you pick another one." : "Its saved key is deleted too."}
                  onConfirm={() => act(() => admin.deleteProvider(p._id), `${p.name} deleted`)}
                ><Trash weight="fill" /></ConfirmButton>
              </li>
            ))}
          </ul>
        </Panel>
      ) : <Empty title="No email provider yet">Add Brevo, Gmail, your own SMTP server or another service. You can switch between them at any time.</Empty>}

      {editing && <ProviderSheet provider={editing} types={types} act={act} onClose={() => setEditing(null)} />}
      {testing && (
        <Sheet small title={`Test ${testing.name}`} onClose={() => setTesting(null)}>
          <Form
            fields={[{ name: "to", label: "Send a test email to", type: "email", required: true }]}
            values={{ to: user.email }} submitLabel="Send test" onCancel={() => setTesting(null)}
            onSubmit={async ({ to }) => {
              // Reload on failure too, so the reason shows in the list
              await act(() => admin.testProvider(testing._id, to), `Test email sent to ${to}`, { reloadOnError: true });
              setTesting(null);
            }}
          />
        </Sheet>
      )}
    </>
  );
}

function ProviderSheet({ provider, types, act, onClose }) {
  const isNew = !provider._id;
  const [typeId, setTypeId] = useState(provider.type ?? "brevo");
  const type = types.find((t) => t.id === typeId);

  const fields = [
    ...type.fields.map(({ secret, options, value, type: kind, ...field }) => ({
      ...field,
      type: options ? "select" : secret ? "password" : kind,
      options,
      required: !secret || isNew || provider.needsKey,
      ...(secret && { autoComplete: "new-password", placeholder: isNew ? undefined : "Saved. Leave empty to keep it" }),
    })),
    { name: "fromName", label: "Sender name", required: true, half: true },
    { name: "fromEmail", label: "Sender email", type: "email", required: true, half: true },
    { name: "name", label: "Name in this list", required: true },
  ];
  const defaults = Object.fromEntries(type.fields.map((f) => [f.name, f.value]));
  const values = isNew ? { ...defaults, fromName: "CareerLink", name: type.label } : { ...provider, ...provider.settings };

  return (
    <Sheet title={isNew ? "Add email provider" : `Edit ${provider.name}`} onClose={onClose}>
      {isNew && (
        <label className="field provider-type">
          Provider
          <select value={typeId} onChange={(e) => setTypeId(e.target.value)}>
            {types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      )}
      <p className="dim provider-type">{type.note}</p>
      <Form
        key={typeId} fields={fields} values={values} submitLabel={isNew ? "Add provider" : "Save changes"} onCancel={onClose}
        onSubmit={async ({ name, fromName, fromEmail, ...settings }) => {
          const data = { type: typeId, name, fromName, fromEmail, settings };
          const saved = await act(() => (isNew ? admin.addProvider(data) : admin.updateProvider(provider._id, data)), isNew ? "Provider added" : "Changes saved");
          if (saved) onClose();
        }}
      />
    </Sheet>
  );
}
