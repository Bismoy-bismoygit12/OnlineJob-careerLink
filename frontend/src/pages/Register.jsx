import { useState } from "react";
import { Link, Navigate } from "react-router";
import { auth } from "../api";
import { homeFor, useAuth } from "../auth";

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
      <main>
        <h1>Waiting for approval</h1>
        <p>Your company account is created. You can log in once an admin approves it.</p>
        <Link to="/login">Go to log in</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Create an account</h1>
      <form onSubmit={submit}>
        <fieldset>
          <legend>I am a</legend>
          {["student", "company"].map((value) => (
            <label key={value}>
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />{" "}
              {value === "student" ? "Student" : "Company"}
            </label>
          ))}
        </fieldset>
        {role === "company" && <label>Company name <input name="companyName" autoComplete="organization" required /></label>}
        <label>Gmail address <input name="email" type="email" autoComplete="username" pattern=".+@gmail\.com" title="Use an address ending in @gmail.com" required /></label>
        <label>Password <input name="password" type="password" autoComplete="new-password" minLength={6} required /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>Create account</button>
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </main>
  );
}
