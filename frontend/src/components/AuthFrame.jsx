import Link from "next/link";
import woman from "../views/home/woman.svg";
import { LogoMark, LogoName } from "./Logo";
import { ThemeButton } from "./Shell";

const SITE = {
  line: "See which jobs fit the skills you already have.",
  text: "Applicants build one profile and apply with it. Companies post jobs and answer them in one place.",
};

export default function AuthFrame({ title, intro = SITE, children }) {
  const logo = <><LogoMark /><LogoName /></>;
  return (
    <div className="gate">
      <header className="gate-top">
        {intro === SITE ? <Link className="logo" href="/">{logo}</Link> : <span className="logo">{logo}</span>}
        <ThemeButton />
      </header>
      <div className="gate-window">
        <div className="gate-intro">
          <p className="gate-line">{intro.line}</p>
          <p>{intro.text}</p>
          <img src={woman.src} width="316" height="372" alt="" />
        </div>
        <main className="gate-form">
          <h1>{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}
