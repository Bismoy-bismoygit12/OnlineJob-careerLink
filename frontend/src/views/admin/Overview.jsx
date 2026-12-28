"use client";

import { AreaChart, SplitBars } from "../../components/charts";
import { Panel, Stats } from "../../components/ui";
import { useData } from "../../data";
import { byWeek } from "../../lib";

export default function Overview() {
  const { statistics: s, students, companies } = useData();
  const approved = companies.filter((c) => c.isApproved).length;
  const waiting = companies.filter((c) => c.isActive && !c.isApproved).length;
  return (
    <>
      <Stats
        items={[
          { label: "Applicants", value: s.totalStudents },
          { label: "Companies", value: s.totalCompanies, note: waiting ? `${waiting} waiting for approval` : "None waiting", tone: waiting ? "warn" : "" },
          { label: "Open jobs", value: s.activeJobs, note: `${s.totalJobs} posted in total` },
          { label: "Applications", value: s.totalApplications, note: `${s.pendingApplications} without an answer` },
          { label: "Approved", value: s.approvedApplications },
        ]}
      />
      <div className="charts">
        <Panel title="New accounts by week" note="Applicants and companies, last 12 weeks">
          <AreaChart points={byWeek([...students, ...companies].map((u) => u.createdAt))} unit="account" />
        </Panel>
        <Panel title="How far things get">
          <SplitBars
            items={[
              { label: "Companies approved", total: companies.length, bright: approved },
              { label: "Jobs open", total: s.totalJobs, bright: s.activeJobs },
              { label: "Applications approved", total: s.totalApplications, bright: s.approvedApplications },
            ]}
            caption="The full bar is the total. The bright part is what is approved or open."
          />
        </Panel>
      </div>
    </>
  );
}
