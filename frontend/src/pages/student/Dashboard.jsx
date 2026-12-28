import { Link } from "react-router";
import { Bell, Briefcase, CalendarCheck, CheckCircle, Circle, Code, FileText, MagnifyingGlass, UserCircle, XCircle } from "@phosphor-icons/react";
import { FeedPanel, OverviewCard, ProgressCard, SideHead, Tile } from "../../components/Dashboard";
import { useData } from "../../data";
import { byStatus, formatDay, formatTime, nextInterview, skillMatch, timeAgo } from "../../lib";

const ICONS = [Code, Briefcase, FileText];

export default function Dashboard() {
  const { jobs, applied, profile, notifications } = useData();
  const applications = applied.applications.filter((a) => a.jobId);
  const count = (status) => byStatus(applications, status).length;
  const next = nextInterview(applications);

  const done = new Set(applications.map((a) => a.jobId._id));
  const share = (job) => skillMatch(job, profile).have / (job.requiredSkills.length || 1);
  const best = jobs.filter((j) => !done.has(j._id)).sort((a, b) => share(b) - share(a)).slice(0, 3);

  const steps = [
    ["Your name", profile.personalDetails.firstName, "/profile"],
    ["Education", profile.education.length, "/profile"],
    ["Skills", profile.skills.length, "/profile"],
    ["Work experience", profile.experience.length, "/profile"],
    ["Resume", profile.resume.uploaded || profile.resume.generated, "/resume"],
  ];

  const feed = notifications.map((n) => {
    const good = ["application_approved", "interview_set"].includes(n.type);
    const Mark = n.type.startsWith("interview") ? CalendarCheck : good ? CheckCircle : XCircle;
    return {
      id: n._id, to: n.type === "interview_set" ? "/applications" : "/notifications", unread: !n.isRead,
      mark: <span className={`feed-icon ${good ? "good" : "bad"}`}><Mark weight="duotone" aria-hidden="true" /></span>,
      title: n.message, time: timeAgo(n.createdAt),
    };
  });

  return (
    <div className="dash">
      <div className="dash-main">
        <div className="dash-top">
          <OverviewCard
            dates={applications.map((a) => a.appliedAt)} unit="application"
            figures={[
              { label: "Waiting", value: count("Pending"), note: "No answer yet" },
              { label: "Applications", value: applications.length, note: `${count("Rejected")} rejected` },
              { label: "Approved", value: count("Approved"), note: "By companies" },
            ]}
          />
          <div className="tiles">
            <Tile to="/jobs" icon={MagnifyingGlass} title="Find a job" />
            {next ? <Tile second to="/applications" icon={CalendarCheck} title="Next interview" label={next.jobId.companyId?.companyName} value={formatDay(next.interview.startsAt)} note={`${formatTime(next.interview.startsAt)}, ${next.interview.kind === "Online" ? "online" : "in person"}`} />
              : <Tile second to="/jobs" icon={Briefcase} title="Open jobs" label="You can apply to" value={jobs.length - jobs.filter((j) => done.has(j._id)).length} note="right now" />}
          </div>
        </div>
        <section>
          <h2 className="dash-title">Jobs that fit you best</h2>
          {best.length ? (
            <div className="progress-cards">
              {best.map((job, i) => (
                <ProgressCard
                  key={job._id} to={`/jobs?open=${job._id}`} icon={ICONS[i]} title={job.title} note={job.companyId?.companyName}
                  label="Skill match" part={skillMatch(job, profile).have} whole={job.requiredSkills.length} unit="skill" tag={job.jobType}
                />
              ))}
            </div>
          ) : <p className="dim">New jobs show here as soon as a company posts one.</p>}
        </section>
      </div>
      <aside className="dash-side">
        <FeedPanel title="Activity" to="/notifications" icon={Bell} tabs={[["All", feed], ["Unread", feed.filter((n) => n.unread)]]} empty="Nothing here right now." />
        <section>
          <SideHead title="Your profile" to="/profile" icon={UserCircle} />
          <ul className="steps">
            {steps.map(([label, value, to]) => (
              <li key={label} className={value ? "done" : ""}>
                {value ? <CheckCircle weight="fill" aria-label="Done:" /> : <Circle weight="bold" aria-label="Missing:" />}
                {label}{!value && <Link to={to}>Add</Link>}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
