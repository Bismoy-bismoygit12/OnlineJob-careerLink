import { Link } from "react-router";
import "@fontsource-variable/figtree";
import "./home.css";
import Journey from "./Journey";
import TryIt from "./TryIt";
import woman from "./woman.svg";
import face from "./woman-face.svg";
import man from "./man.svg";

const QUESTIONS = [
  ["What do I need to sign up?", "A Gmail address and a password. We email you a 6-digit code to confirm the address is yours."],
  [
    "Do I need a resume?",
    "You can upload one as a PDF, up to 5 MB, or make one here and download it. Companies also see your profile with your skills, education and work experience.",
  ],
  [
    "How is the skill match counted?",
    "A company lists the skills a job needs. CareerLink counts how many of them are in your profile. You can apply even if some are missing.",
  ],
  [
    "Can my company post a job right away?",
    "Not at once. After you register, an admin checks your company. Once it is approved you can log in and post jobs.",
  ],
];

// The public front page. People who are logged in go to their own home instead (see App.jsx).
export default function Home() {
  return (
    <div className="home">
      <div className="lead">
        <div className="wrap">
          <header>
            <Link className="logo" to="/"><Mark /><Name /></Link>
            <Link className="login" to="/login">Log in</Link>
            <Link className="action" to="/register">Sign up</Link>
          </header>
          <main className="intro">
            <img src={woman} width="316" height="372" alt="" />
            <div className="pitch">
              <h1>Find work that fits what you can do</h1>
              <p>Pick your skills below and watch the jobs line up. Then apply with one profile.</p>
              <Link className="action" to="/register">Create an account</Link>
            </div>
            <img src={man} width="324" height="430" alt="" />
          </main>
          <TryIt />
        </div>
      </div>

      <Journey />
      <Reasons />

      <section className="wrap">
        <div className="faq">
          <h2>Good to know</h2>
          <div>
            {QUESTIONS.map(([question, answer], i) => (
              <details key={question} open={i === 0}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="closing">
        <div className="wrap">
          <div>
            <h2>Start with your profile</h2>
            <p>Your skills go in first. The jobs that fit come up next.</p>
          </div>
          <div className="closing-actions">
            <Link className="action white" to="/register">Create an account</Link>
            <Link className="action outline" to="/login">Log in</Link>
          </div>
        </div>
      </section>
      <footer>
        <div className="wrap">
          <span className="logo"><Name /></span>
          <p>A job site for applicants and companies</p>
        </div>
      </footer>
    </div>
  );
}

const Name = () => <span>Career<b>Link</b></span>;

const Mark = () => (
  <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#1549d2" />
    <path d="M12 10h-1a6 6 0 0 0 0 12h1m8-12h1a6 6 0 0 1 0 12h-1m-8-6h8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

function Reasons() {
  return (
    <section className="reasons">
      <div className="wrap">
        <h2>Made to be clear for both sides</h2>
        <div className="bento">
          <article className="tile tile-profile">
            <h3>One profile for every job</h3>
            <p>Add your skills, education and work once. It goes with each application.</p>
            <div className="example">
              <img className="face" src={face} alt="" />
              <div><strong>Nusrat Jahan</strong><small>Example profile</small></div>
              <ul className="tags"><li>Python</li><li>DSA</li><li>JavaScript</li><li>BSC</li></ul>
            </div>
          </article>
          <article className="tile tile-answers">
            <h3>No guessing</h3>
            <p>You are notified when a company approves or rejects you.</p>
            <ul className="answers">
              <li><i />Your application for Python intern has been approved</li>
              <li><i className="no" />Your application for Software engineer has been rejected</li>
            </ul>
          </article>
          <article className="tile tile-resume">
            <svg viewBox="0 0 150 130" aria-hidden="true">
              <path d="M24 8h62l24 24v90H24z" fill="#e9f0ff" />
              <path d="M86 8v24h24z" fill="#b9cdfb" />
              <path d="M40 48h48M40 64h52M40 80h30" stroke="#7ea2f7" strokeWidth="7" strokeLinecap="round" />
              <path d="M89 86V74a17 17 0 0 1 34 0v12" fill="none" stroke="#0b2265" strokeWidth="8" />
              <rect x="78" y="84" width="56" height="42" rx="11" fill="#1549d2" />
              <circle cx="106" cy="102" r="5.5" fill="#fff" />
              <path d="M106 104v9" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <h3>Your resume stays private</h3>
            <p>Only you, companies you apply to and the site's admin can open the PDF.</p>
          </article>
          <article className="tile tile-checked">
            <svg viewBox="0 0 170 180" aria-hidden="true">
              <path d="M85 6l72 26v58c0 44-32 70-72 84-40-14-72-40-72-84V32z" fill="#fff" fillOpacity=".18" />
              <path d="M85 24l55 20v46c0 34-24 54-55 66-31-12-55-32-55-66V44z" fill="#fff" />
              <path d="M60 88l18 18 34-38" fill="none" stroke="#1fa152" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <h3>Every company is checked</h3>
              <p>An admin approves each new company. Until then it cannot log in or post a job.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
