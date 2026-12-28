import { ThemeButton } from "./Shell";

export default function AuthFrame({ title, children }) {
  return (
    <div className="gate">
      <div className="gate-window">
        <div className="gate-intro">
          <p className="brand">CareerLink</p>
          <p className="gate-line">See which jobs fit the skills you already have.</p>
          <p className="dim">Students build one profile and apply with it. Companies post jobs and answer applicants in one place.</p>
        </div>
        <main className="gate-form">
          <header><h1>{title}</h1><ThemeButton /></header>
          {children}
        </main>
      </div>
    </div>
  );
}
