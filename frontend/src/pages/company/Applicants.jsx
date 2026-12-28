import { useState } from "react";
import { useSearchParams } from "react-router";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { company, fileUrls } from "../../api";
import Board from "../../components/Board";
import FileLink from "../../components/FileLink";
import Interview from "../../components/Interview";
import { ConfirmButton, Empty, Orb, Sheet, Skills, Status } from "../../components/ui";
import { useData } from "../../data";
import { documentName, formatDate, formatDateTime, interviewDone, plural, skillMatch, studentName, timeAgo } from "../../lib";
import InterviewSheet from "./InterviewSheet";

export default function Applicants() {
  const { applications, jobs, act } = useData();
  const [params, setParams] = useSearchParams();
  const [jobId, setJobId] = useState(params.get("job") ?? "");
  const [search, setSearch] = useState(params.get("search") ?? ""); // the dashboard links here with ?job= or ?search=
  const setOpen = (id) => setParams(id ? { open: id } : {}, { replace: true });

  // An application whose student or job is gone has nothing to show
  const valid = applications.filter((a) => a.jobId && a.studentId);
  if (!valid.length) return <Empty title="No applicants yet">People who apply to your jobs show up here.</Empty>;
  const words = search.trim().toLowerCase();
  const shown = valid
    .filter((a) => !jobId || a.jobId._id === jobId)
    .filter((a) => !words || `${studentName(a.studentId, a.studentId.userId?.email)} ${a.jobId.title} ${a.studentId.skills.map((s) => s.skill).join(" ")}`.toLowerCase().includes(words));
  const open = valid.find((a) => a._id === params.get("open"));

  return (
    <>
      <div className="tools">
        <label className="inline">
          Job
          <select value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">All jobs</option>
            {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
          </select>
        </label>
        <label className="search">
          <MagnifyingGlass weight="bold" aria-hidden="true" />
          <input type="search" placeholder="Name, job or skill" aria-label="Search applicants" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      <Board
        applications={shown}
        emptyText={words || jobId ? { Pending: "None here.", Approved: "None here.", Rejected: "None here." } : { Pending: "No one is waiting.", Approved: "No one approved yet.", Rejected: "No one rejected." }}
        renderCard={(a) => {
          const { have, needed } = skillMatch(a.jobId, a.studentId);
          const name = studentName(a.studentId, a.studentId.userId?.email);
          return (
            <button key={a._id} type="button" className="card" onClick={() => setOpen(a._id)}>
              <span className="card-head">
                <Orb name={name} image={a.studentId.personalDetails.profileImage} />
                <span className="card-title"><strong>{name}</strong><small>{a.jobId.title}</small></span>
              </span>
              <span className="match" aria-hidden="true">{needed.map((n) => <i key={n.name} className={n.has ? "has" : ""} />)}</span>
              <span className="card-foot"><small>{have} of {plural(needed.length, "skill")}</small><small>{timeAgo(a.appliedAt)}</small></span>
              {a.interview && <small>Interview {formatDateTime(a.interview.startsAt)}</small>}
            </button>
          );
        }}
      />
      {open && <Applicant application={open} act={act} onClose={() => setOpen(null)} />}
    </>
  );
}

function Applicant({ application, act, onClose }) {
  const { studentId: profile, jobId: job, status, interview } = application;
  const [scheduling, setScheduling] = useState(false);
  const { phone, address, profileImage } = profile.personalDetails;
  const email = profile.userId?.email;
  const name = studentName(profile, email);
  const decide = (call, done) => act(() => call(application._id), done);
  // Selecting someone leads straight to the interview date; closing that leaves them approved without one
  const approve = async () => {
    if (await decide(company.approve, "Approved. Now set an interview date.")) setScheduling(true);
  };
  return (
    <Sheet title={name} onClose={onClose}>
      <div className="who">
        <Orb name={name} image={profileImage} size={56} />
        <div>
          <strong>{job.title}</strong>
          <p className="dim">Applied {timeAgo(application.appliedAt)}</p>
        </div>
        <Status value={status} />
      </div>
      <dl className="facts">
        {email && <div><dt>Email</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>}
        {phone && <div><dt>Phone</dt><dd><a href={`tel:${phone}`}>{phone}</a></dd></div>}
        {address && <div><dt>Address</dt><dd>{address}</dd></div>}
      </dl>
      {status === "Approved" && (
        <>
          <h3>Interview</h3>
          {interview ? <Interview applicationId={application._id} interview={interview} /> : <p className="dim">No date yet.</p>}
          <div className="row interview-actions">
            <button type="button" className="btn" onClick={() => setScheduling(true)}>{interview ? "Change interview" : "Set interview date"}</button>
            {interview && (
              <ConfirmButton
                label="Cancel interview" title="Cancel this interview?" text={`${name} is notified. You can set a new date later.`}
                onConfirm={() => decide(company.cancelInterview, interviewDone("Interview cancelled"))}
              />
            )}
          </div>
        </>
      )}
      <h3>Skills for this job</h3>
      <Skills items={skillMatch(job, profile).needed} />
      <h3>All skills</h3>
      {profile.skills.length ? (
        <ul className="plain">{profile.skills.map((s) => <li key={s._id}><strong>{s.skill}</strong>, {plural(s.yearsOfExperience, "year")}{s.relatedProjects && <p className="dim">{s.relatedProjects}</p>}</li>)}</ul>
      ) : <p className="dim">None added.</p>}
      <h3>Education</h3>
      {profile.education.length ? (
        <ul className="plain">{profile.education.map((e) => <li key={e._id}><strong>{e.institute}</strong><p className="dim">{e.degree}, CGPA {e.cgpa}, {e.passingYear}</p></li>)}</ul>
      ) : <p className="dim">None added.</p>}
      <h3>Work experience</h3>
      {profile.experience.length ? (
        <ul className="plain">{profile.experience.map((e) => <li key={e._id}><strong>{e.position} at {e.companyName}</strong><p className="dim">{e.role}, {formatDate(e.startDate)} to {formatDate(e.endDate)}</p></li>)}</ul>
      ) : <p className="dim">None added.</p>}
      <h3>Resume</h3>
      {profile.resume.uploaded ? <FileLink load={() => fileUrls.resume(profile._id)}>Open PDF</FileLink>
        : profile.resume.generated ? <pre className="resume">{profile.resume.generated}</pre>
        : <p className="dim">This applicant has not added a resume.</p>}
      {application.documents.length > 0 && (
        <>
          <h3>Documents</h3>
          <div className="row">
            {application.documents.map((d) => <FileLink key={d._id} load={() => fileUrls.document(d._id)}>{documentName(d)}</FileLink>)}
          </div>
        </>
      )}
      <div className="sheet-foot row">
        {status !== "Rejected" && <button className="btn danger" onClick={() => decide(company.reject, "Rejected. The applicant is notified.")}>Reject</button>}
        {status !== "Approved" && <button className="btn primary" onClick={approve}>Approve</button>}
      </div>
      {scheduling && <InterviewSheet application={application} name={name} onClose={() => setScheduling(false)} />}
    </Sheet>
  );
}
