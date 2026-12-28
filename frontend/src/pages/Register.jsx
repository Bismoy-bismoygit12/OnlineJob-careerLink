import { useState } from "react";
import { Link, Navigate } from "react-router";
import { auth } from "../api";
import { homeFor, useAuth } from "../auth";
import AuthFrame from "../components/AuthFrame";

export default function Register() {
  const { user, signIn } = useAuth();
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const result = await auth.register(data);
      // Companies cannot use the site until an admin approves them.
      if (result.user.isApproved) signIn(result);
      else setPending(true);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <AuthFrame title="Waiting for approval">
        <p>Your company account is created. You can log in once an admin approves it.</p>
        <Link className="btn" to="/login">Go to log in</Link>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Create an account">
      <form className="form" onSubmit={submit}>
        <fieldset className="segments">
          <legend>I am a</legend>
          {["student", "company"].map((value) => (
            <label key={value}>
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
              <span>{value === "student" ? "Student" : "Company"}</span>
            </label>
          ))}
        </fieldset>
        {role === "company" && <label className="field">Company name <input name="companyName" autoComplete="organization" required /></label>}
        <label className="field">Gmail address <input name="email" type="email" autoComplete="username" pattern=".+@gmail\.com" title="Use an address ending in @gmail.com" required /></label>
        <label className="field">Password <input name="password" type="password" autoComplete="new-password" minLength={6} required /></label>
        {error && <p role="alert" className="bad-text">{error}</p>}
        <button className="btn primary wide" disabled={busy}>Create account</button>
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </AuthFrame>
  );
}
