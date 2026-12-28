"use client";

import { useState } from "react";
import { Briefcase, CaretRight, GraduationCap, PencilSimple, Plus, Trash, Wrench } from "@phosphor-icons/react";
import { student } from "../../api";
import { useAuth } from "../../auth";
import Security from "../../components/Security";
import { ConfirmButton, FileButton, Form, Orb, Panel, Sheet } from "../../components/ui";
import { DEGREES, SKILLS } from "../../constants";
import { useData } from "../../data";
import { formatDate, plural, studentName } from "../../lib";

const day = (value) => value?.slice(0, 10);

const LISTS = {
  education: {
    title: "Education", icon: GraduationCap, noun: "education", empty: "Add your degree so companies can see where you studied.",
    fields: [
      { name: "institute", label: "Institute", required: true },
      { name: "degree", label: "Degree", type: "select", options: DEGREES, half: true },
      { name: "cgpa", label: "CGPA", type: "number", step: "0.01", min: 0.01, max: 10, required: true, half: true },
      { name: "passingYear", label: "Passing year", type: "number", min: 1900, max: new Date().getFullYear() + 10, required: true },
    ],
    heading: (e) => e.institute, detail: (e) => `${e.degree}, CGPA ${e.cgpa}, ${e.passingYear}`,
  },
  skills: {
    title: "Skills", icon: Wrench, noun: "skill", empty: "Add your skills to see how well each job fits you.",
    fields: [
      { name: "skill", label: "Skill", type: "select", options: SKILLS },
      { name: "yearsOfExperience", label: "Years of experience", type: "number", min: 0, step: "0.5", required: true },
      { name: "relatedProjects", label: "Projects where you used it (optional)", type: "textarea", rows: 3 },
    ],
    heading: (s) => s.skill,
    detail: (s) => `${plural(s.yearsOfExperience, "year")}${s.relatedProjects ? `. ${s.relatedProjects}` : ""}`,
  },
  experience: {
    title: "Work experience", icon: Briefcase, noun: "experience", empty: "Internships and part-time work count too.",
    fields: [
      { name: "companyName", label: "Company", required: true },
      { name: "position", label: "Position", required: true, half: true },
      { name: "role", label: "Role", required: true, half: true },
      { name: "startDate", label: "Start date", type: "date", required: true, half: true },
      { name: "endDate", label: "End date", type: "date", required: true, half: true },
    ],
    values: (e) => ({ ...e, startDate: day(e.startDate), endDate: day(e.endDate) }),
    heading: (e) => `${e.position} at ${e.companyName}`,
    detail: (e) => `${e.role}, ${formatDate(e.startDate)} to ${formatDate(e.endDate)}`,
  },
};

// "Java, React and 2 more"
function summary(items, heading) {
  if (!items.length) return "Nothing added yet";
  const rest = items.length - 2;
  return items.slice(0, 2).map(heading).join(", ") + (rest > 0 ? ` and ${rest} more` : "");
}

export default function Profile() {
  const { profile, act } = useData();
  const { user } = useAuth();
  const [open, setOpen] = useState(null); // a key of LISTS

  return (
    <div className="columns">
      <Panel title="Personal details">
        <div className="who">
          <Orb name={studentName(profile, user.email)} image={profile.personalDetails.profileImage} size={64} />
          <div>
            <strong>{studentName(profile, user.email)}</strong>
            <p className="dim">{user.email}</p>
          </div>
          <FileButton label="Change photo" accept="image/png,image/jpeg" onPick={(file) => act(() => student.uploadImage(file), "Photo changed")} />
        </div>
        <Form
          submitLabel="Save details"
          values={profile.personalDetails}
          onSubmit={(data) => act(() => student.savePersonal(data), "Details saved")}
          fields={[
            { name: "firstName", label: "First name", autoComplete: "given-name", half: true },
            { name: "lastName", label: "Last name", autoComplete: "family-name", half: true },
            { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
            { name: "address", label: "Address", autoComplete: "street-address" },
          ]}
        />
      </Panel>

      <div className="stack">
        <nav className="stack" aria-label="Profile sections">
          {Object.entries(LISTS).map(([key, { title, icon: Icon, heading }]) => (
            <button key={key} type="button" className="section-button" aria-haspopup="dialog" onClick={() => setOpen(key)}>
              <span className="orb"><Icon weight="fill" aria-hidden="true" /></span>
              <span className="section-text">
                <strong>{title}</strong>
                <span className="dim">{summary(profile[key], heading)}</span>
              </span>
              <CaretRight weight="bold" aria-hidden="true" />
            </button>
          ))}
        </nav>
        <Security />
      </div>

      {open && <Section key={open} name={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

// One section's entries, with its form in the same sheet. An empty section starts on the form.
function Section({ name, onClose }) {
  const { profile, act } = useData();
  const { title, noun, empty, fields, values, heading, detail } = LISTS[name];
  const items = profile[name];
  const calls = student[name];
  const [editing, setEditing] = useState(items.length ? null : {}); // {} adds, { item } edits

  if (editing) {
    const { item } = editing;
    return (
      <Sheet title={`${item ? "Edit" : "Add"} ${noun}`} onClose={onClose}>
        <Form
          fields={fields.map((field, i) => (i ? field : { ...field, autoFocus: true }))}
          values={item && values ? values(item) : item}
          submitLabel="Save"
          onCancel={() => (items.length ? setEditing(null) : onClose())}
          onSubmit={async (data) => {
            const saved = await act(() => (item ? calls.update(item._id, data) : calls.add(data)), "Saved");
            if (saved) setEditing(null);
          }}
        />
      </Sheet>
    );
  }

  return (
    <Sheet title={title} onClose={onClose}>
      {items.length ? (
        <ul className="entries">
          {items.map((item) => (
            <li key={item._id}>
              <div><strong>{heading(item)}</strong><p className="dim">{detail(item)}</p></div>
              <button className="round" aria-label={`Edit ${heading(item)}`} onClick={() => setEditing({ item })}><PencilSimple weight="fill" /></button>
              <ConfirmButton
                className="round" label="Delete" title={`Delete ${noun}?`}
                text={`${heading(item)} will be removed from your profile.`}
                onConfirm={() => act(() => calls.remove(item._id), "Deleted")}
              ><Trash weight="fill" /></ConfirmButton>
            </li>
          ))}
        </ul>
      ) : <p className="dim">{empty}</p>}
      <div className="sheet-foot row">
        <button className="btn primary" autoFocus onClick={() => setEditing({})}><Plus weight="bold" aria-hidden="true" />Add {noun}</button>
      </div>
    </Sheet>
  );
}
