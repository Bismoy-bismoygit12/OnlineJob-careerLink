"use client";

import { useState } from "react";
import { student } from "../../api";
import Board from "../../components/Board";
import Interview from "../../components/Interview";
import { DocumentChecks, Empty, Orb, Sheet, Stats } from "../../components/ui";
import { useData } from "../../data";
import { byStatus, plural, timeAgo } from "../../lib";

export default function Applications() {
  const { applied, documents, act } = useData();
  const [sharing, setSharing] = useState(null); // an application id
  const applications = applied.applications.filter((a) => a.jobId);
  const open = applications.find((a) => a._id === sharing);
  if (!applications.length) return <Empty title="No applications yet">Open a job and press Apply. You can follow the answer here.</Empty>;
  return (
    <>
      <Stats
        items={[
          { label: "Applied", value: applications.length },
          { label: "Waiting", value: byStatus(applications, "Pending").length },
          { label: "Approved", value: byStatus(applications, "Approved").length },
          { label: "Rejected", value: byStatus(applications, "Rejected").length },
        ]}
      />
      <Board
        applications={applications}
        emptyText={{ Pending: "Nothing waiting for an answer.", Approved: "No approvals yet.", Rejected: "No rejections." }}
        renderCard={({ _id, jobId: job, appliedAt, documents: shared, interview }) => (
          <article key={_id} className="card">
            <span className="card-head">
              <Orb name={job.companyId?.companyName} image={job.companyId?.logo} />
              <span className="card-title"><strong>{job.title}</strong><small>{job.companyId?.companyName}</small></span>
            </span>
            <span className="card-foot"><strong>{job.salary}</strong><small>Applied {timeAgo(appliedAt)}</small></span>
            {interview && <Interview applicationId={_id} interview={interview} />}
            {documents.length > 0 && (
              <button type="button" className="btn" onClick={() => setSharing(_id)}>
                {shared.length ? `${plural(shared.length, "document")} shared` : "Share documents"}
              </button>
            )}
          </article>
        )}
      />
      {open && <ShareSheet application={open} documents={documents} act={act} onClose={() => setSharing(null)} />}
    </>
  );
}

function ShareSheet({ application, documents, act, onClose }) {
  const [chosen, setChosen] = useState(application.documents.map((d) => d._id));
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const saved = await act(() => student.shareDocuments(application._id, chosen), "Shared documents updated");
    setBusy(false);
    if (saved) onClose();
  }
  return (
    <Sheet small title={application.jobId.companyId?.companyName ?? application.jobId.title} onClose={onClose}>
      <DocumentChecks documents={documents} chosen={chosen} onChange={setChosen} />
      <div className="row end">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" disabled={busy} onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}
