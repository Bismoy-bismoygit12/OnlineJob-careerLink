"use client";

import { useState } from "react";
import { MagnifyingGlass, Trash } from "@phosphor-icons/react";
import { admin } from "../../api";
import { ConfirmButton, Empty, Orb, Panel } from "../../components/ui";
import { useData } from "../../data";
import { formatDate, studentName } from "../../lib";

export default function Students() {
  const { students, act } = useData();
  const [search, setSearch] = useState("");
  if (!students.length) return <Empty title="No applicants yet">Applicants show here when they register.</Empty>;
  const words = search.trim().toLowerCase();
  const shown = students.filter((s) => `${studentName(s.profile, s.email)} ${s.email}`.toLowerCase().includes(words));
  return (
    <>
      <div className="tools">
        <label className="search">
          <MagnifyingGlass weight="bold" aria-hidden="true" />
          <input type="search" placeholder="Name or email" aria-label="Search applicants" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      {shown.length ? (
        <Panel>
          <ul className="entries">
            {shown.map((s) => {
              const name = studentName(s.profile, s.email);
              return (
                <li key={s._id}>
                  <Orb name={name} image={s.profile?.personalDetails?.profileImage} />
                  <div>
                    <strong>{name}</strong>
                    <p className="dim">{s.email}, joined {formatDate(s.createdAt)}{s.profile?.skills.length > 0 && `. ${s.profile.skills.map((k) => k.skill).join(", ")}`}</p>
                  </div>
                  <ConfirmButton
                    className="round" label="Delete applicant" title={`Delete ${name}?`}
                    text="The account, profile, resume, documents and applications will be deleted for good."
                    onConfirm={() => act(() => admin.deleteUser(s._id), `${name} deleted`)}
                  ><Trash weight="fill" /></ConfirmButton>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : <Empty title="No applicants match">Try another name or email.</Empty>}
    </>
  );
}
