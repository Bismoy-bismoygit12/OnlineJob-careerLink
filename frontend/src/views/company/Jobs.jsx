"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { company } from "../../api";
import { ConfirmButton, Empty, Form, Sheet } from "../../components/ui";
import { JOB_TYPES, SKILLS } from "../../constants";
import { useData } from "../../data";
import { byStatus, plural, timeAgo } from "../../lib";
import { useQuery } from "../../navigation";

const FIELDS = [
  { name: "title", label: "Job title", required: true },
  { name: "position", label: "Position", placeholder: "Junior, senior, intern", required: true, half: true },
  { name: "jobType", label: "Type", type: "select", options: JOB_TYPES, half: true },
  { name: "salary", label: "Salary", placeholder: "30,000 BDT a month", required: true, half: true },
  { name: "experienceRequired", label: "Experience needed", placeholder: "1 year", required: true, half: true },
  { name: "numberOfPositions", label: "Openings", type: "number", min: 1, required: true },
  { name: "requiredSkills", label: "Skills needed", type: "checks", options: SKILLS },
  { name: "description", label: "About the job", type: "textarea", required: true },
];

export default function Jobs() {
  const { jobs, applications, act } = useData();
  const [params, setQuery] = useQuery();
  const [editing, setEditing] = useState(params.has("new") ? {} : null);
  const close = () => { setEditing(null); setQuery({}); };

  return (
    <>
      <div className="tools">
        <button className="btn primary" onClick={() => setEditing({})}><Plus weight="bold" aria-hidden="true" />Post a job</button>
      </div>
      {jobs.length ? (
        <ul className="cards pops">
          {jobs.map((job) => {
            const own = applications.filter((a) => a.jobId?._id === job._id);
            const waiting = byStatus(own, "Pending").length;
            const answered = own.length ? Math.round(((own.length - waiting) / own.length) * 100) : 0;
            return (
              <li key={job._id}>
                <article className="card pop">
                  <span className="progress-icon"><Briefcase weight="duotone" aria-hidden="true" /></span>
                  <strong className="progress-title">{job.title}</strong>
                  <span className="dim">{job.jobType}, posted {timeAgo(job.createdAt)}</span>
                  <span className="pop-pay">{job.salary}</span>
                  <span className="progress-row"><strong>Answered</strong><strong>{answered}%</strong></span>
                  <span className="progress-bar" aria-hidden="true"><i style={{ width: `${answered}%` }} /></span>
                  <span className="progress-row">
                    <Link className="pop-link" href={`/company/applicants?job=${job._id}`}>{plural(own.length, "applicant")}{waiting > 0 && `, ${waiting} waiting`}</Link>
                    <span className={`status ${job.isActive ? "approved" : "closed"}`}>{job.isActive ? "Open" : "Closed"}</span>
                  </span>
                  <span className="pop-actions">
                    <button className="btn" onClick={() => act(() => company.updateJob(job._id, { isActive: !job.isActive }), job.isActive ? "Job closed" : "Job reopened")}>
                      {job.isActive ? "Close job" : "Reopen job"}
                    </button>
                    <button className="round" aria-label={`Edit ${job.title}`} onClick={() => setEditing(job)}><PencilSimple weight="fill" /></button>
                    <ConfirmButton
                      className="round" label="Delete job" title="Delete this job?"
                      text={`${job.title} and its ${plural(own.length, "application")} will be deleted for good. To stop new applicants but keep these, close the job instead.`}
                      onConfirm={() => act(() => company.deleteJob(job._id), "Job deleted")}
                    ><Trash weight="fill" /></ConfirmButton>
                  </span>
                </article>
              </li>
            );
          })}
        </ul>
      ) : <Empty title="No jobs posted">Post one and applicants can apply right away.</Empty>}

      {editing && (
        <Sheet title={editing._id ? "Edit job" : "Post a job"} onClose={close}>
          <Form
            fields={FIELDS} values={editing} submitLabel={editing._id ? "Save changes" : "Post job"} onCancel={close}
            onSubmit={async (data) => {
              const ok = await act(() => (editing._id ? company.updateJob(editing._id, data) : company.createJob(data)), editing._id ? "Changes saved" : "Job posted");
              if (ok) close();
            }}
          />
        </Sheet>
      )}
    </>
  );
}
