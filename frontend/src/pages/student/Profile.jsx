import { useState } from "react";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { student } from "../../api";
import { useAuth } from "../../auth";
import { ConfirmButton, FileButton, Form, Orb, Panel, Sheet } from "../../components/ui";
import { DEGREES, SKILLS } from "../../constants";
import { useData } from "../../data";
import { formatDate, plural, studentName } from "../../lib";

const day = (value) => value?.slice(0, 10);

const LISTS = {
  education: {
    title: "Education", noun: "education", empty: "Add your degree so companies can see where you studied.",
    fields: [
      { name: "institute", label: "Institute", required: true },
      { name: "degree", label: "Degree", type: "select", options: DEGREES, half: true },
      { name: "cgpa", label: "CGPA", type: "number", step: "0.01", min: 0.01, max: 10, required: true, half: true },
      { name: "passingYear", label: "Passing year", type: "number", min: 1900, max: new Date().getFullYear() + 10, required: true },
    ],
    heading: (e) => e.institute, detail: (e) => `${e.degree}, CGPA ${e.cgpa}, ${e.passingYear}`,
  },
  skills: {
    title: "Skills", noun: "skill", empty: "Add your skills to see how well each job fits you.",
    fields: [
      { name: "skill", label: "Skill", type: "select", options: SKILLS },
      { name: "yearsOfExperience", label: "Years of experience", type: "number", min: 0, step: "0.5", required: true },
      { name: "relatedProjects", label: "Projects where you used it (optional)", type: "textarea", rows: 3 },
    ],
    heading: (s) => s.skill,
    detail: (s) => `${plural(s.yearsOfExperience, "year")}${s.relatedProjects ? `. ${s.relatedProjects}` : ""}`,
  },
  experience: {
    title: "Work experience", noun: "experience", empty: "Internships and part-time work count too.",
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

export default function Profile() {
  const { profile, act } = useData();
  const { user } = useAuth();
  const [editing, setEditing] = useState(null); // { list, item }
  const list = editing && LISTS[editing.list];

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
        {Object.entries(LISTS).map(([key, { title, noun, empty, heading, detail }]) => (
          <Panel
            key={key}
            title={title}
            action={<button className="btn" onClick={() => setEditing({ list: key })}><Plus weight="bold" aria-hidden="true" />Add {noun}</button>}
          >
            {profile[key].length ? (
              <ul className="entries">
                {profile[key].map((item) => (
                  <li key={item._id}>
                    <div><strong>{heading(item)}</strong><p className="dim">{detail(item)}</p></div>
                    <button className="round" aria-label={`Edit ${heading(item)}`} onClick={() => setEditing({ list: key, item })}><PencilSimple weight="fill" /></button>
                    <ConfirmButton
                      className="round" label="Delete" title={`Delete ${noun}?`}
                      text={`${heading(item)} will be removed from your profile.`}
                      onConfirm={() => act(() => student[key].remove(item._id), "Deleted")}
                    ><Trash weight="fill" /></ConfirmButton>
                  </li>
                ))}
              </ul>
            ) : <p className="dim">{empty}</p>}
          </Panel>
        ))}
      </div>

      {editing && (
        <Sheet title={`${editing.item ? "Edit" : "Add"} ${list.noun}`} onClose={() => setEditing(null)}>
          <Form
            fields={list.fields}
            values={editing.item && list.values ? list.values(editing.item) : editing.item}
            submitLabel="Save"
            onCancel={() => setEditing(null)}
            onSubmit={async (data) => {
              const calls = student[editing.list];
              const saved = await act(() => (editing.item ? calls.update(editing.item._id, data) : calls.add(data)), "Saved");
              if (saved) setEditing(null);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}
