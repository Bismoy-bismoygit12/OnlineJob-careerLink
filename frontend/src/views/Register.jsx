"use client";

import { useState } from "react";
import Link from "next/link";
import { auth } from "../api";
import { GuestOnly, useAuth } from "../auth";
import AuthFrame from "../components/AuthFrame";
import { useQuery } from "../navigation";

// Kept for this tab: phones may reload the page while the person is in their email app.
const WAITING_KEY = "careerlink_signup";
const readWaiting = () => {
  try {
    return JSON.parse(sessionStorage.getItem(WAITING_KEY));
  } catch {
    return null;
  }
};

export default function Register() {
  return <GuestOnly title="Create an account"><Steps /></GuestOnly>;
}

function Steps() {
  const { signIn } = useAuth();
  const [waiting, setWaiting] = useState(readWaiting); // { ticket, email } once a code is sent
  const [pending, setPending] = useState(false);

  const wait = (signup) => {
    if (signup) sessionStorage.setItem(WAITING_KEY, JSON.stringify(signup));
    else sessionStorage.removeItem(WAITING_KEY);
    setWaiting(signup);
  };

  if (pending) {
    return (
      <AuthFrame title="Waiting for approval">
        <p>Your email is confirmed and your company account is created. You can log in once an admin approves it.</p>
        <Link className="btn" href="/login">Go to log in</Link>
      </AuthFrame>
    );
  }

  if (waiting) {
    return (
      <CodeStep
        {...waiting}
        onBack={() => wait(null)}
        onDone={(result) => {
          wait(null);
          // Companies cannot use the site until an admin approves them.
          if (result.user.isApproved) signIn(result);
          else setPending(true);
        }}
      />
    );
  }

  return <DetailsStep onSent={({ ticket, email }) => wait({ ticket, email })} />;
}

function DetailsStep({ onSent }) {
  // The home page links here with ?role=company
  const [role, setRole] = useState(useQuery()[0].get("role") === "company" ? "company" : "student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      onSent(await auth.register(data));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Create an account">
      <form className="form" onSubmit={submit}>
        <fieldset className="segments">
          <legend>I am a</legend>
          {["student", "company"].map((value) => (
            <label key={value}>
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
              <span>{value === "student" ? "Applicant" : "Company"}</span>
            </label>
          ))}
        </fieldset>
        {role === "company" && <label className="field">Company name <input name="companyName" autoComplete="organization" required /></label>}
        <label className="field">Gmail address <input name="email" type="email" autoComplete="username" pattern=".+@gmail\.com" title="Use an address ending in @gmail.com" required /></label>
        <label className="field">Password, at least 8 characters <input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        {error && <p role="alert" className="bad-text">{error}</p>}
        <button className="btn primary wide" disabled={busy}>{busy ? "Sending the code" : "Send code to my Gmail"}</button>
      </form>
      <p>Already registered? <Link href="/login">Log in</Link></p>
    </AuthFrame>
  );
}

function CodeStep({ ticket, email, onDone, onBack }) {
  const [message, setMessage] = useState(null); // { text, bad }
  const [busy, setBusy] = useState(false);

  async function run(work) {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (e) {
      setMessage({ text: e.message, bad: true });
    }
    setBusy(false);
  }

  function submit(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    run(async () => onDone(await auth.verifyCode({ ticket, code })));
  }

  const resend = () =>
    run(async () => {
      await auth.resendCode(ticket);
      setMessage({ text: "A new code is on its way. The old one no longer works." });
    });

  return (
    <AuthFrame key="code" title="Check your Gmail">
      <p className="dim">We sent a 6-digit code to {email}. If it is not there in a minute, look in Spam.</p>
      <form className="form" onSubmit={submit}>
        <label className="field">
          6-digit code
          <input name="code" className="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{3} ?[0-9]{3}" title="6 digits" maxLength={7} autoFocus required />
        </label>
        {message && <p role={message.bad ? "alert" : "status"} className={message.bad ? "bad-text" : "dim"}>{message.text}</p>}
        <button className="btn primary wide" disabled={busy}>Create account</button>
      </form>
      <div className="tools">
        <button type="button" className="btn" disabled={busy} onClick={resend}>Send a new code</button>
        <button type="button" className="btn" onClick={onBack}>Change details</button>
      </div>
    </AuthFrame>
  );
}
