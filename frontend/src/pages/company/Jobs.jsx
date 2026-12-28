import { useState } from "react";
import { useSearchParams } from "react-router";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { company } from "../../api";
import { ConfirmButton, Empty, Form, Panel, Sheet } from "../../components/ui";
import { JOB_TYPES, SKILLS } from "../../constants";
import { useData } from "../../data";
import { plural, timeAgo } from "../../lib";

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
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(params.has("new") ? {} : null);
  const close = () => { setEditing(null); setParams({}, { replace: true }); };

  return (
    <>
      <div className="tools">
        <button className="btn primary" onClick={() => setEditing({})}><Plus weight="bold" aria-hidden="true" />Post a job</button>
      </div>
      {jobs.length ? (
        <Panel>
          <ul className="entries">
            {jobs.map((job) => {
              const count = applications.filter((a) => a.jobId?._id === job._id).length;
              return (
                <li key={job._id}>
                  <i className={`mark ${job.isActive ? "approved" : ""}`} />
                  <div>
                    <strong>{job.title}</strong>
                    <p className="dim">{job.isActive ? "Open" : "Closed"}, {job.jobType}, {job.salary}. {plural(count, "applicant")}. Posted {timeAgo(job.createdAt)}.</p>
                  </div>
                  <button className="btn" onClick={() => act(() => company.updateJob(job._id, { isActive: !job.isActive }), job.isActive ? "Job closed" : "Job reopened")}>
                    {job.isActive ? "Close job" : "Reopen job"}
                  </button>
                  <button className="round" aria-label={`Edit ${job.title}`} onClick={() => setEditing(job)}><PencilSimple weight="fill" /></button>
                  <ConfirmButton
                    className="round" label="Delete job" title="Delete this job?"
                    text={`${job.title} and its ${plural(count, "application")} will be deleted for good. To stop new applicants but keep these, close the job instead.`}
                    onConfirm={() => act(() => company.deleteJob(job._id), "Job deleted")}
                  ><Trash weight="fill" /></ConfirmButton>
                </li>
              );
            })}
          </ul>
        </Panel>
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
