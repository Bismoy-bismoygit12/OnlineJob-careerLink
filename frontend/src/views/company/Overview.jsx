"use client";

import Link from "next/link";
import { Briefcase, CalendarCheck, Code, Kanban, Plus, UsersThree } from "@phosphor-icons/react";
import { FeedPanel, OverviewCard, ProgressCard, RingPanel, RowsPanel, SideHead, Tile } from "../../components/Dashboard";
import { Empty, Orb } from "../../components/ui";
import { useData } from "../../data";
import { byStatus, formatDay, formatTime, plural, skillMatch, studentName, timeAgo, upcomingInterviews } from "../../lib";

const ICONS = [Code, Briefcase, UsersThree];
const nameOf = (a) => studentName(a.studentId, a.studentId?.userId?.email);
const linkTo = (a) => `/company/applicants?open=${a._id}`;

export default function Overview() {
  const { jobs, applications: all } = useData();
  if (!jobs.length) {
    return (
      <>
        <Empty title="Post your first job">Applicants can apply as soon as it is posted.</Empty>
        <p className="center"><Link className="btn primary" href="/company/jobs?new=1">Post a job</Link></p>
      </>
    );
  }
  // An application whose student or job is gone has nothing to open
  const applications = all.filter((a) => a.jobId && a.studentId);
  const count = (status) => byStatus(applications, status).length;
  const interviews = upcomingInterviews(applications);
  const [next] = interviews;
  const open = jobs.filter((j) => j.isActive).length;

  const busiest = jobs
    .map((job) => {
      const own = applications.filter((a) => a.jobId._id === job._id);
      return { job, total: own.length, waiting: byStatus(own, "Pending").length };
    })
    .sort((a, b) => b.waiting - a.waiting || b.total - a.total)
    .slice(0, 3);

  // An applicant to two jobs counts for each, as everywhere on this page
  const answered = applications.length - count("Pending");
  const fit = { all: 0, half: 0, less: 0 };
  for (const a of applications) {
    const needed = a.jobId.requiredSkills.length;
    const share = needed ? skillMatch(a.jobId, a.studentId).have / needed : 1;
    fit[share === 1 ? "all" : share >= 0.5 ? "half" : "less"]++;
  }
  // Here one person counts once, however many jobs they applied to
  const people = [...new Map(applications.map((a) => [a.studentId._id, a.studentId])).values()];
  const skills = new Map();
  for (const person of people) for (const { skill } of person.skills ?? []) skills.set(skill, (skills.get(skill) ?? 0) + 1);
  const common = [...skills].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 5);

  const feed = applications.map((a) => ({
    id: a._id, to: linkTo(a), waiting: a.status === "Pending",
    mark: <Orb name={nameOf(a)} image={a.studentId.personalDetails.profileImage} size={42} />,
    title: nameOf(a), text: a.jobId.title, time: timeAgo(a.appliedAt),
  }));

  return (
    <div className="dash">
      <div className="dash-main">
        <div className="dash-top">
          <OverviewCard
            dates={applications.map((a) => a.appliedAt)} unit="applicant"
            figures={[
              { label: "Waiting for you", value: count("Pending"), note: "To answer" },
              { label: "Applicants", value: applications.length, note: `${count("Rejected")} rejected` },
              { label: "Approved", value: count("Approved"), note: "By you" },
            ]}
          />
          <div className="tiles">
            <Tile to="/company/jobs?new=1" icon={Plus} title="Post a job" />
            {next ? <Tile second to={linkTo(next)} icon={CalendarCheck} title="Next interview" label={nameOf(next)} value={formatDay(next.interview.startsAt)} note={`${formatTime(next.interview.startsAt)}, ${next.interview.kind === "Online" ? "online" : "in person"}`} />
              : <Tile second to="/company/jobs" icon={Briefcase} title="Your jobs" label="Open now" value={String(open)} note={`${jobs.length} posted in total`} />}
          </div>
        </div>
        <section>
          <h2 className="dash-title">Your jobs <span className="dim">{open} open, {jobs.length} posted in total</span></h2>
          <div className="progress-cards">
            {busiest.map(({ job, total, waiting }, i) => (
              <ProgressCard
                key={job._id} to={`/company/applicants?job=${job._id}`} icon={ICONS[i]} title={job.title} note={`${job.isActive ? "Open" : "Closed"}, ${job.jobType}`}
                label="Answered" part={total - waiting} whole={total} unit="applicant" tag={waiting > 0 && `${waiting} waiting`}
              />
            ))}
          </div>
        </section>
        <section>
          <h2 className="dash-title close">Analytics <span className="dim">all applicants so far</span></h2>
          {applications.length ? (
            <div className="analytics">
              <RingPanel
                title="Your answers" center={[`${Math.round((answered / applications.length) * 100)}%`, "answered"]}
                parts={[["Approved", "approved"], ["Waiting", "pending"], ["Rejected", "rejected"]].map(([label, mark]) => ({ label, mark, value: count(label === "Waiting" ? "Pending" : label) }))}
              />
              <RowsPanel
                title="Skill match" whole={applications.length} note="Compared with the skills each job asks for"
                items={[{ label: "All skills", value: fit.all }, { label: "Half or more", value: fit.half }, { label: "Less than half", value: fit.less }]}
              />
              <RowsPanel title="Most common skills" whole={people.length} items={common} note={common.length ? `Out of ${people.length === 1 ? "1 person" : `${people.length} people`}` : "No applicant has added skills yet."} />
            </div>
          ) : <p className="dim">Charts show here after the first applicant.</p>}
        </section>
      </div>
      <aside className="dash-side">
        <FeedPanel title="Applicants" to="/company/applicants" icon={Kanban} tabs={[["Waiting", feed.filter((a) => a.waiting)], ["All", feed]]} empty="No one is waiting for an answer." />
        <section>
          <SideHead title="Interviews" to="/company/applicants" icon={CalendarCheck} />
          {interviews.length ? (
            <ul className="dates">
              {interviews.slice(0, 3).map((a) => (
                <li key={a._id}>
                  <Link href={linkTo(a)}>
                    <time dateTime={a.interview.startsAt}>{formatDay(a.interview.startsAt)}</time>
                    <span><strong>{nameOf(a)}</strong><small>{formatTime(a.interview.startsAt)}, {plural(a.interview.minutes, "minute")}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="dim">Approve an applicant to set an interview.</p>}
        </section>
      </aside>
    </div>
  );
}
