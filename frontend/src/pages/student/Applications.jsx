import Board from "../../components/Board";
import { Empty, Orb, Stats } from "../../components/ui";
import { useData } from "../../data";
import { byStatus, timeAgo } from "../../lib";

export default function Applications() {
  const applications = useData().applied.applications.filter((a) => a.jobId);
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
        renderCard={({ _id, jobId: job, appliedAt }) => (
          <article key={_id} className="card">
            <span className="card-head">
              <Orb name={job.companyId?.companyName} image={job.companyId?.logo} />
              <span className="card-title"><strong>{job.title}</strong><small>{job.companyId?.companyName}</small></span>
            </span>
            <span className="card-foot"><strong>{job.salary}</strong><small>Applied {timeAgo(appliedAt)}</small></span>
          </article>
        )}
      />
    </>
  );
}
