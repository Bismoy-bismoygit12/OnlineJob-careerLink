"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Sparkle, Trash } from "@phosphor-icons/react";
import { fileUrls, student } from "../../api";
import FileLink from "../../components/FileLink";
import { ConfirmButton, Empty, Field, FileButton, Panel, Sheet } from "../../components/ui";
import { DOCUMENT_KINDS } from "../../constants";
import { useData } from "../../data";
import { documentName, formatDate } from "../../lib";

export default function Resume() {
  const { profile, act } = useData();
  const { uploaded, generated } = profile.resume;
  return (
    <div className="columns">
      <div className="stack">
        <Panel title="What companies see">
          <p className="dim">
            {uploaded ? "Companies you apply to can open this PDF."
              : generated ? "Companies you apply to see the simple text resume you made earlier, until you add a PDF."
              : "Nothing yet. Make a resume here, or upload a PDF of up to 5 MB."}
          </p>
          <div className="row">
            {uploaded && <FileLink load={() => fileUrls.resume(profile._id)}>Open PDF</FileLink>}
            <FileButton label={uploaded ? "Replace PDF" : "Upload PDF"} accept="application/pdf" onPick={(file) => act(() => student.uploadResume(file), "Resume uploaded")} />
          </div>
        </Panel>
        <Documents />
      </div>
      <Maker />
    </div>
  );
}

function Documents() {
  const { documents, act } = useData();
  const [adding, setAdding] = useState(false);
  return (
    <Panel title="Documents" action={<button className="btn" onClick={() => setAdding(true)}><Plus weight="bold" aria-hidden="true" />Add document</button>}>
      <div className="stack">
        <p className="dim">Certificates, academic transcript, NID and so on. Private until you tick them when you apply for a job.</p>
        {documents.length > 0 && (
          <ul className="entries short">
            {documents.map((d) => (
              <li key={d._id}>
                <div><strong>{documentName(d)}</strong><p className="dim">Added {formatDate(d.createdAt)}</p></div>
                <FileLink load={() => fileUrls.document(d._id)} label={`Open ${documentName(d)}`}>Open</FileLink>
                <ConfirmButton
                  className="round" label="Delete" title={`Delete ${documentName(d)}?`}
                  text="Companies you shared it with can no longer open it."
                  onConfirm={() => act(() => student.deleteDocument(d._id), "Document deleted")}
                ><Trash weight="fill" /></ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </div>
      {adding && <AddDocument act={act} onClose={() => setAdding(false)} />}
    </Panel>
  );
}

function AddDocument({ act, onClose }) {
  const form = useRef(null);
  return (
    <Sheet small title="Add document" onClose={onClose}>
      <form className="form" ref={form} onSubmit={(e) => e.preventDefault()}>
        <Field name="kind" label="Type" type="select" options={DOCUMENT_KINDS} />
        <Field name="title" label="Name (optional)" maxLength={100} placeholder="For example: BSc certificate" />
        <p className="dim">PDF, JPG or PNG, up to 5 MB.</p>
        <div className="row end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <FileButton
            label="Choose file" accept="application/pdf,image/jpeg,image/png"
            onPick={async (file) => {
              const values = Object.fromEntries(new FormData(form.current));
              if (await act(() => student.addDocument(file, values), "Document added")) onClose();
            }}
          />
        </div>
      </form>
    </Sheet>
  );
}

function Maker() {
  const { profile, resume, act } = useData();
  const { draft, aiReady } = resume;
  const [asking, setAsking] = useState(false);
  const [editing, setEditing] = useState(false);
  const shown = draft || editing;
  return (
    <Panel
      title="Make a resume"
      action={shown && aiReady && <button className="btn" onClick={() => setAsking(true)}><Sparkle weight="fill" aria-hidden="true" />Write again with AI</button>}
    >
      {!profile.personalDetails.firstName ? (
        <Empty title="Add your name first">
          Your name, contact details, education and skills on the resume come from your <Link href="/profile">profile</Link>.
        </Empty>
      ) : shown ? <Editor key={draft?.updatedAt ?? "new"} draft={draft} /> : (
        <div className="stack">
          <p className="dim">
            {aiReady ? "The AI writes the text from your profile and your notes. You check it, change what you like and get a PDF."
              : "Write a few lines about yourself. The rest comes from your profile, and you get a PDF."}
          </p>
          <div className="row">
            {aiReady && <button className="btn primary" onClick={() => setAsking(true)}><Sparkle weight="fill" aria-hidden="true" />Write with AI</button>}
            <button className={aiReady ? "btn" : "btn primary"} onClick={() => setEditing(true)}>Write it myself</button>
          </div>
        </div>
      )}
      {asking && <AskAi replaces={Boolean(draft)} act={act} onClose={() => setAsking(false)} />}
    </Panel>
  );
}

function AskAi({ replaces, act, onClose }) {
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const notes = new FormData(event.currentTarget).get("notes").trim();
    setBusy(true);
    const written = await act(() => student.writeResume(notes), "Written. Check every line before you use it.");
    setBusy(false);
    if (written) onClose();
  }
  return (
    <Sheet title="Write with AI" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field
          name="notes" label="Tell the AI about yourself" type="textarea" rows={9} maxLength={4000}
          placeholder="What you did in each job, your projects, courses, awards, and the kind of job you want. Bangla or English."
        />
        <p className="dim">
          The AI is Google Gemini. It gets these notes and your education, skills and work experience, not your name, contact details or documents.
          Leave private details out of the notes.
        </p>
        {replaces && <p>This replaces the text you have now.</p>}
        <div className="row end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? "Writing, up to a minute" : "Write my resume"}</button>
        </div>
      </form>
    </Sheet>
  );
}

const toLines = (value) => value.split("\n").map((line) => line.trim()).filter(Boolean);

function Editor({ draft }) {
  const { profile, act, load } = useData();
  const form = useRef(null);
  const [busy, setBusy] = useState(false);
  const { uploaded } = profile.resume;

  const read = () => {
    const data = new FormData(form.current);
    return {
      headline: data.get("headline"),
      summary: data.get("summary"),
      experience: profile.experience.map((e) => ({ id: e._id, points: toLines(data.get(`job-${e._id}`)) })),
      projects: toLines(data.get("projects")),
      achievements: toLines(data.get("achievements")),
    };
  };
  // Every button saves first, so the PDF always matches the text on screen.
  const save = () => student.saveResume(read());
  const publish = async () => {
    setBusy(true);
    await act(async () => { await save(); await student.useResume(); }, "Companies now see this resume");
    setBusy(false);
  };

  return (
    <form className="editor" ref={form} onSubmit={(e) => { e.preventDefault(); act(save, "Saved"); }}>
      <Field name="headline" label="Headline" value={draft?.headline} maxLength={120} placeholder="For example: Junior Java Developer" />
      <Field name="summary" label="Summary" type="textarea" rows={4} value={draft?.summary} maxLength={1000} />
      {profile.experience.map((e) => (
        <Field
          key={e._id} name={`job-${e._id}`} type="textarea" rows={4} label={`What you did as ${e.position} at ${e.companyName}, one point per line`}
          value={draft?.experience.find((d) => d.id === e._id)?.points.join("\n")}
        />
      ))}
      <Field name="projects" label="Projects, one per line" type="textarea" rows={3} value={draft?.projects.join("\n")} />
      <Field name="achievements" label="Awards, courses and languages, one per line" type="textarea" rows={3} value={draft?.achievements.join("\n")} />
      <p className="dim">Your name, contact details, education, skills and job dates come from your <Link href="/profile">profile</Link>.</p>
      <div className="row">
        <button className="btn">Save</button>
        <FileLink load={async () => { await save(); load(); return fileUrls.resumePreview(); }}>See the PDF</FileLink>
        {uploaded ? (
          <ConfirmButton
            className="btn primary" label="Use this resume" title="Replace your current PDF?"
            text="Companies you applied to will see this resume instead of the PDF they can open now." onConfirm={publish}
          />
        ) : <button type="button" className="btn primary" disabled={busy} onClick={publish}>Use this resume</button>}
      </div>
    </form>
  );
}
