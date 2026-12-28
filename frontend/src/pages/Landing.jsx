import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Briefcase, Check } from "@phosphor-icons/react";
import "@fontsource-variable/gabarito";
import Board from "../components/Board";
import { ThemeButton } from "../components/Shell";
import { Orb } from "../components/ui";
import { SKILLS } from "../constants";
import { plural, skillMatch } from "../lib";
import "./landing.css";

// Made-up jobs and people. The page says so next to them.
const JOBS = [
  { title: "Python intern", jobType: "Part-time", salary: "15,000 BDT a month", hue: "blue", requiredSkills: ["Python", "DSA"] },
  { title: "Junior web developer", jobType: "Full-time", salary: "30,000 BDT a month", hue: "pink", requiredSkills: ["JavaScript", "MERN Stack"] },
  { title: "Software engineer", jobType: "Full-time", salary: "60,000 BDT a month", hue: "violet", requiredSkills: ["C / C++", "Java", "DSA"] },
  { title: "Backend developer", jobType: "Full-time", salary: "45,000 BDT a month", hue: "green", requiredSkills: ["Java", "Backend Developer"] },
];
const APPLICANTS = [
  { name: "Nusrat Jahan", skills: ["Python", "DSA"], status: "Pending" },
  { name: "Rahim Uddin", skills: ["Python"], status: "Pending" },
  { name: "Tisha Hasan", skills: ["DSA"], status: "Pending" },
  { name: "Imran Akter", skills: ["Python", "DSA"], status: "Approved" },
];

const PATHS = [
  {
    who: "If you are looking for a job",
    steps: [
      ["Sign up with Gmail", "Type the 6-digit code we email you."],
      ["Fill in your profile", "Skills, education and work experience, plus a resume."],
      ["Apply", "One press sends your profile. No form for each job."],
      ["Get an answer", "You are notified when the company approves or rejects you."],
    ],
  },
  {
    who: "If you are hiring",
    steps: [
      ["Register your company", "Use a Gmail address and confirm it with a code."],
      ["Wait for approval", "An admin checks each new company before it can log in."],
      ["Post a job", "Set the salary, the type and the skills it needs."],
      ["Answer applicants", "Read their profile and resume, then approve or reject."],
    ],
  },
];

export default function Landing() {
  useEffect(() => {
    document.title = "CareerLink";
  }, []);

  return (
    <div className="land">
      <div className="land-hero">
        <header className="land-bar land-wrap">
          <p className="land-brand"><img src="/icon.svg" alt="" width="30" height="30" />CareerLink</p>
          <ThemeButton />
          <Link className="btn" to="/login">Log in</Link>
        </header>
        <main className="land-wrap land-first">
          <div className="land-pitch">
            <h1><span>Pick your skills.</span> <span>See which jobs fit.</span></h1>
            <p>CareerLink compares every job with the skills in your profile, so you know where you stand before you apply.</p>
            <div className="row">
              <Link className="btn primary land-big" to="/register">Create an account</Link>
              <a className="btn land-big" href="#hiring">I am hiring</a>
            </div>
          </div>
          <SkillMatcher />
        </main>
      </div>

      <section className="land-hiring" id="hiring">
        <div className="land-wrap">
          <div className="land-head">
            <h2>Hiring? Every applicant is on one board.</h2>
            <p>You see how many of the job's skills each person has. Approve or reject them, and they are told right away. Try it here.</p>
          </div>
          <HiringBoard />
        </div>
      </section>

      <section className="land-wrap land-paths">
        <h2>From sign up to answer</h2>
        {PATHS.map(({ who, steps }) => (
          <div key={who} className="land-path">
            <h3>{who}</h3>
            <ol>
              {steps.map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}
            </ol>
          </div>
        ))}
      </section>

      <section className="land-end">
        <div className="land-wrap">
          <div>
            <h2>Your resume is not public</h2>
            <p>Only you, the companies you apply to and the site's admin can open the PDF.</p>
          </div>
          <div className="row">
            <Link className="btn primary land-big" to="/register">Create an account</Link>
            <Link className="btn land-big" to="/login">Log in</Link>
          </div>
        </div>
        <footer className="land-wrap">
          <p>CareerLink, a job site for applicants and companies</p>
        </footer>
      </section>
    </div>
  );
}

// The real skill match, on example jobs
function SkillMatcher() {
  const [chosen, setChosen] = useState(["Python", "JavaScript", "DSA"]);
  const profile = { skills: chosen.map((skill) => ({ skill })) };
  const jobs = JOBS.map((job) => ({ ...job, ...skillMatch(job, profile) }));
  const ranked = [...jobs].sort((a, b) => b.have / b.needed.length - a.have / a.needed.length);
  const full = jobs.filter((j) => j.have === j.needed.length).length;
  const toggle = (skill) => setChosen(chosen.includes(skill) ? chosen.filter((s) => s !== skill) : [...chosen, skill]);

  return (
    <section className="land-window" aria-label="Try the skill match">
      <fieldset className="land-skills">
        <legend>Your skills</legend>
        {SKILLS.map((skill) => (
          <label key={skill}>
            <input type="checkbox" checked={chosen.includes(skill)} onChange={() => toggle(skill)} />
            <Check weight="bold" aria-hidden="true" />
            {skill}
          </label>
        ))}
      </fieldset>
      <p className="land-result" role="status">
        {chosen.length === 0 ? "Pick a skill to see what fits." : `You have every skill for ${full} of these ${JOBS.length} example jobs.`}
      </p>
      <ul className="land-jobs" style={{ "--count": JOBS.length }}>
        {jobs.map((job) => (
          <li key={job.title} style={{ "--rank": ranked.findIndex((r) => r.title === job.title) }}>
            <span className={`orb ${job.hue}`}><Briefcase weight="fill" aria-hidden="true" /></span>
            <span className="card-title"><strong>{job.title}</strong><small>{job.jobType}, {job.salary}</small></span>
            <span className="land-have">{job.have} of {plural(job.needed.length, "skill")}</span>
            <span className="land-needs">
              {job.needed.map(({ name, has }) => <span key={name} className={has ? "has" : ""}>{name}</span>)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function HiringBoard() {
  const [people, setPeople] = useState(APPLICANTS);
  const [last, setLast] = useState(null);
  const job = JOBS[0];

  const decide = (name, status) => {
    setPeople(people.map((p) => (p.name === name ? { ...p, status } : p)));
    setLast({ name, status });
  };
  const reset = () => {
    setPeople(APPLICANTS);
    setLast(null);
  };

  return (
    <div className="land-window land-board">
      <div className="land-board-top">
        <p><strong>{job.title}</strong> <span className="dim">Example applicants</span></p>
        {last && <button type="button" className="btn" onClick={reset}>Start over</button>}
      </div>
      <Board
        applications={people}
        emptyText={{ Pending: "No one is waiting.", Approved: "No one approved yet.", Rejected: "No one rejected." }}
        renderCard={({ name, skills, status }) => {
          const { have, needed } = skillMatch(job, { skills: skills.map((skill) => ({ skill })) });
          return (
            <article key={name} className="card">
              <div className="card-head">
                <Orb name={name} />
                <span className="card-title"><strong>{name}</strong><small>{have} of {plural(needed.length, "skill")}</small></span>
              </div>
              <span className="match" aria-hidden="true">{needed.map((n) => <i key={n.name} className={n.has ? "has" : ""} />)}</span>
              {status === "Pending" && (
                <div className="land-decide">
                  <button type="button" className="btn" onClick={() => decide(name, "Rejected")} aria-label={`Reject ${name}`}>Reject</button>
                  <button type="button" className="btn primary" onClick={() => decide(name, "Approved")} aria-label={`Approve ${name}`}>Approve</button>
                </div>
              )}
            </article>
          );
        }}
      />
      <div className="land-told" role="status">
        {last ? (
          <p key={last.name}>
            <i className={`mark ${last.status.toLowerCase()}`} />
            <span><small>{last.name} is told</small><strong>Your application for {job.title} has been {last.status.toLowerCase()}</strong></span>
          </p>
        ) : (
          <p className="dim">Approve or reject someone to see the message they get.</p>
        )}
      </div>
    </div>
  );
}
