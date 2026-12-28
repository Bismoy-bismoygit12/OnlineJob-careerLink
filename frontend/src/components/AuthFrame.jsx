import { Link } from "react-router";
import { ThemeButton } from "./Shell";

const SITE = {
  line: "See which jobs fit the skills you already have.",
  text: "Applicants build one profile and apply with it. Companies post jobs and answer them in one place.",
};

export default function AuthFrame({ title, intro = SITE, children }) {
  return (
    <div className="gate">
      <div className="gate-window">
        <div className="gate-intro">
          <p className="brand">{intro === SITE ? <Link to="/">CareerLink</Link> : "CareerLink"}</p>
          <p className="gate-line">{intro.line}</p>
          <p className="dim">{intro.text}</p>
        </div>
        <main className="gate-form">
          <header><h1>{title}</h1><ThemeButton /></header>
          {children}
        </main>
      </div>
    </div>
  );
}
