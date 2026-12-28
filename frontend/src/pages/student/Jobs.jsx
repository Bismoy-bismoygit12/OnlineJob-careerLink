import { useState } from "react";
import { useSearchParams } from "react-router";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { student } from "../../api";
import { JobFacts } from "../../components/JobFacts";
import { DocumentChecks, Empty, Orb, Segments, Sheet, Skills, Status } from "../../components/ui";
import { JOB_TYPES } from "../../constants";
import { useData } from "../../data";
import { plural, skillMatch, timeAgo } from "../../lib";

export default function Jobs() {
  const { jobs, applied, profile, documents, act } = useData();
  const [type, setType] = useState("");
  const [order, setOrder] = useState("new");
  const [params, setParams] = useSearchParams(); // the dashboard links here with ?open= or ?search=
  const [search, setSearch] = useState(params.get("search") ?? "");
  const openId = params.get("open");
  const setOpenId = (id) => setParams(id ? { open: id } : {}, { replace: true });
  const [chosen, setChosen] = useState([]); // documents to send along, none unless ticked

  const applicationFor = new Map(applied.applications.map((a) => [a.jobId?._id, a]));
  const words = search.trim().toLowerCase();
  const shown = jobs
    .filter((j) => !type || j.jobType === type)
    .filter((j) => !words || `${j.title} ${j.position} ${j.companyId?.companyName} ${j.requiredSkills.join(" ")}`.toLowerCase().includes(words));
  if (order === "match") {
    const share = (j) => skillMatch(j, profile).have / (j.requiredSkills.length || 1);
    shown.sort((a, b) => share(b) - share(a));
  }
  const open = jobs.find((j) => j._id === openId);

  return (
    <>
      <div className="tools">
        <Segments label="Job type" value={type} onChange={setType} options={[["", "All jobs"], ...JOB_TYPES.map((t) => [t, t])]} />
        <Segments label="Order" value={order} onChange={setOrder} options={[["new", "Newest"], ["match", "Best skill match"]]} />
        <label className="search">
          <MagnifyingGlass weight="bold" aria-hidden="true" />
          <input type="search" placeholder="Title, company or skill" aria-label="Search jobs" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>

      {shown.length === 0 ? (
        jobs.length ? (
          <Empty title="No jobs match">Try a different word, or show all job types.</Empty>
        ) : (
          <Empty title="No jobs posted yet">New jobs show here as soon as a company posts one. Fill in your profile meanwhile.</Empty>
        )
      ) : (
        <ul className="cards pops">
          {shown.map((job) => {
            const { have, needed } = skillMatch(job, profile);
            const application = applicationFor.get(job._id);
            return (
              <li key={job._id}>
                <button type="button" className="card pop" onClick={() => { setOpenId(job._id); setChosen([]); }}>
                  <Orb name={job.companyId?.companyName} image={job.companyId?.logo} size={64} />
                  <strong className="progress-title">{job.title}</strong>
                  <span className="dim">{job.companyId?.companyName}</span>
                  <span className="pop-pay">{job.salary}</span>
                  <span className="progress-row"><strong>Skill match</strong><strong>{needed.length ? Math.round((have / needed.length) * 100) : 100}%</strong></span>
                  <span className="match" aria-hidden="true">{needed.map((n) => <i key={n.name} className={n.has ? "has" : ""} />)}</span>
                  <span className="progress-row"><small>{have} of {plural(needed.length, "skill")}, {timeAgo(job.createdAt)}</small>{application ? <Status value={application.status} /> : <span className="tag">{job.jobType}</span>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {open && (
        <Sheet title={open.title} onClose={() => setOpenId(null)}>
          <div className="who">
            <Orb name={open.companyId?.companyName} image={open.companyId?.logo} size={44} />
            <div><strong>{open.companyId?.companyName}</strong><p className="dim">Posted {timeAgo(open.createdAt)}</p></div>
          </div>
          <JobFacts job={open} />
          <h3>Skills needed</h3>
          <Skills items={skillMatch(open, profile).needed} />
          <h3>About the job</h3>
          <p className="prose">{open.description}</p>
          {documents.length > 0 && !applicationFor.has(open._id) && (
            <div className="share">
              <DocumentChecks documents={documents} chosen={chosen} onChange={setChosen} />
              <p className="dim">Only the ones you tick are sent. You can change this later under Applications.</p>
            </div>
          )}
          <div className="sheet-foot">
            {applicationFor.has(open._id) ? (
              <p>You applied {timeAgo(applicationFor.get(open._id).appliedAt)}. <Status value={applicationFor.get(open._id).status} /></p>
            ) : (
              <button className="btn primary wide" onClick={() => act(() => student.apply(open._id, chosen), "Applied", { reloadOnError: true })}>Apply</button>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
