"use client";

import { admin } from "../../api";
import { ConfirmButton, Form, Panel } from "../../components/ui";
import { useData } from "../../data";
import { timeAgo } from "../../lib";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export default function Ai() {
  const { ai, act } = useData();
  const saved = ai && !ai.needsKey;
  return (
    <Panel
      className="narrow" title="Google Gemini"
      action={saved && <button className="btn" onClick={() => act(admin.testAi, "The AI works", { reloadOnError: true })}>Test</button>}
    >
      <div className="stack">
        <p className="dim">
          Writes resumes for applicants. Make a key in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.
          On the free plan Google can use what is sent to improve its products, and people may read it. CareerLink leaves out names, contact details and
          documents, but turn on billing in Google before many real applicants use this.
        </p>
        {!ai && <p>No key yet. Applicants can still write the text themselves and get a PDF.</p>}
        {ai?.needsKey && <p className="bad-text">The saved key cannot be read any more. Enter it again.</p>}
        {ai?.lastError ? <p className="bad-text">Last try failed {timeAgo(ai.lastUsedAt)}: {ai.lastError}</p>
          : ai?.lastUsedAt && <p className="dim">Last used {timeAgo(ai.lastUsedAt)}</p>}
        <Form
          key={ai ? "saved" : "new"} submitLabel="Save" values={{ model: ai?.model ?? DEFAULT_MODEL }}
          onSubmit={(data) => act(() => admin.saveAi(data), "Saved")}
          fields={[
            { name: "apiKey", label: "API key", type: "password", autoComplete: "new-password", required: !saved, placeholder: saved ? "Saved. Leave empty to keep it" : undefined },
            { name: "model", label: "Model", required: true },
          ]}
        />
        {ai && (
          <div className="row"><ConfirmButton label="Delete key" title="Delete the AI key?" text="Applicants can no longer let the AI write. Resumes they already have stay." onConfirm={() => act(admin.deleteAi, "Key deleted")} /></div>
        )}
      </div>
    </Panel>
  );
}
