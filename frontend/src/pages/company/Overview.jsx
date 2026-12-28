import { Link } from "react-router";
import { AreaChart, SplitBars } from "../../components/charts";
import { Empty, Panel, Stats } from "../../components/ui";
import { useData } from "../../data";
import { byStatus, byWeek } from "../../lib";

export default function Overview() {
  const { jobs, applications } = useData();
  if (!jobs.length) {
    return (
      <>
        <Empty title="Post your first job">Applicants can apply as soon as it is posted.</Empty>
        <p className="center"><Link className="btn primary" to="/company/jobs?new=1">Post a job</Link></p>
      </>
    );
  }
  const count = (status) => byStatus(applications, status).length;
  const perJob = jobs
    .map((job) => {
      const own = applications.filter((a) => a.jobId?._id === job._id);
      return { label: job.title, total: own.length, bright: byStatus(own, "Approved").length };
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);
  return (
    <>
      <Stats
        items={[
          { label: "Applicants", value: applications.length },
          { label: "Waiting for you", value: count("Pending") },
          { label: "Approved", value: count("Approved") },
          { label: "Rejected", value: count("Rejected") },
          { label: "Open jobs", value: jobs.filter((j) => j.isActive).length, note: `${jobs.length} posted in total` },
        ]}
      />
      <div className="charts">
        <Panel title="Applicants by week" note="Last 12 weeks"><AreaChart points={byWeek(applications.map((a) => a.appliedAt))} unit="applicant" /></Panel>
        <Panel title="Busiest jobs"><SplitBars items={perJob} caption="The full bar is every applicant. The bright part is who you approved." /></Panel>
      </div>
    </>
  );
}
