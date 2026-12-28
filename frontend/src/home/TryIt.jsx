import { useState } from "react";
import { Link } from "react-router";
import { Check } from "@phosphor-icons/react";
import { SKILLS } from "../constants";

// Made-up jobs and people, shown as examples only
const JOBS = [
  { title: "Python intern", about: "Part-time, 15,000 BDT a month", needs: ["Python", "DSA"] },
  { title: "Junior web developer", about: "Full-time, 30,000 BDT a month", needs: ["JavaScript", "MERN Stack", "Frontend Developer"] },
  { title: "Backend developer", about: "Full-time, 45,000 BDT a month", needs: ["Java", "Backend Developer", "Database (MongoDB, MySQL)"] },
  { title: "Software engineer", about: "Full-time, 60,000 BDT a month", needs: ["C / C++", "Java", "DSA"] },
];
const PEOPLE = [
  { name: "Nusrat Jahan", have: 2, color: "#b8337a" },
  { name: "Rahim Uddin", have: 1, color: "#13803f" },
  { name: "Tisha Hasan", have: 1, color: "#a85508" },
];

export default function TryIt() {
  const [hiring, setHiring] = useState(false);
  return (
    <section className="try" aria-label="Try CareerLink">
      <div className="roles" role="group" aria-label="Who are you">
        <button type="button" aria-pressed={!hiring} onClick={() => setHiring(false)}>I want a job</button>
        <button type="button" aria-pressed={hiring} onClick={() => setHiring(true)}>I am hiring</button>
      </div>
      {hiring ? <Hiring /> : <Matching />}
    </section>
  );
}

function Matching() {
  const [known, setKnown] = useState(["Python", "DSA", "JavaScript"]);
  const toggle = (skill) => setKnown(known.includes(skill) ? known.filter((s) => s !== skill) : [...known, skill]);

  const have = JOBS.map((job) => job.needs.filter((s) => known.includes(s)).length);
  const share = (i) => have[i] / JOBS[i].needs.length;
  const order = JOBS.map((_, i) => i).sort((a, b) => share(b) - share(a) || a - b);
  const full = JOBS.filter((_, i) => share(i) === 1).length;

  return (
    <div className="view">
      <div>
        <h2>What can you do?</h2>
        <p role="status">
          {known.length === 0
            ? "Tap a skill to begin."
            : `You have every skill for ${full} of these ${JOBS.length} example jobs.${full < JOBS.length ? " Tap more and watch the others fill up." : ""}`}
        </p>
        <div className="chips">
          {SKILLS.map((skill) => (
            <button key={skill} type="button" aria-pressed={known.includes(skill)} onClick={() => toggle(skill)}>
              <Check size={18} weight="bold" aria-hidden="true" />
              {skill.replace(/ \(.*/, "")}
            </button>
          ))}
        </div>
      </div>
      <ul className="jobs" aria-label="Example jobs">
        {JOBS.map((job, i) => (
          <li key={job.title} className={share(i) === 1 ? "full" : undefined} style={{ "--k": order.indexOf(i) }}>
            <strong>{job.title}</strong>
            <em>{have[i]} of {job.needs.length} skills</em>
            <small>{job.about}</small>
            <div className="meter">
              {job.needs.map((skill, n) => <i key={skill} className={n < have[i] ? "on" : undefined} />)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Hiring() {
  const [decisions, setDecisions] = useState({});
  const [told, setTold] = useState("The message each person gets shows here.");
  const decide = (name, status) => {
    setDecisions({ ...decisions, [name]: status });
    setTold(`${name} gets: "Your application for Python intern has been ${status}"`);
  };

  return (
    <div className="view">
      <div>
        <h2>Who should get the job?</h2>
        <p>
          These example people applied for Python intern. You see how many of its skills each one has. Approve or reject them and see
          what they are told.
        </p>
        <Link className="action white" to="/register" state={{ role: "company" }}>Register your company</Link>
      </div>
      <div>
        <div className="people">
          {PEOPLE.map(({ name, have, color }) => (
            <div key={name} className="person" style={{ "--c": color }}>
              <span aria-hidden="true">{name.split(" ").map((w) => w[0]).join("")}</span>
              <div>
                <h3>{name}</h3>
                <small>Has {have} of 2 skills</small>
              </div>
              <div>
                {decisions[name] ? (
                  <b className={`decision ${decisions[name]}`}>{decisions[name] === "approved" ? "Approved" : "Rejected"}</b>
                ) : (
                  <>
                    <button type="button" aria-label={`Reject ${name}`} onClick={() => decide(name, "rejected")}>Reject</button>
                    <button type="button" className="yes" aria-label={`Approve ${name}`} onClick={() => decide(name, "approved")}>Approve</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <p className="told" role="status">{told}</p>
      </div>
    </div>
  );
}
