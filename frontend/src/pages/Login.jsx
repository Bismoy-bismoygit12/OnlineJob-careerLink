import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { auth } from "../api";
import { homeFor, useAuth } from "../auth";

export default function Login({ admin = false }) {
  const { user, signIn } = useAuth();
  const from = useLocation().state?.from?.pathname;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from ?? homeFor(user)} replace />;

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      signIn(await (admin ? auth.adminLogin(data) : auth.login(data)));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>{admin ? "Admin log in" : "Log in"}</h1>
      <form onSubmit={submit}>
        {!admin && (
          <fieldset>
            <legend>I am a</legend>
            <label><input type="radio" name="role" value="student" defaultChecked /> Student</label>
            <label><input type="radio" name="role" value="company" /> Company</label>
          </fieldset>
        )}
        <label>Gmail address <input name="email" type="email" autoComplete="username" required /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>Log in</button>
      </form>
      {!admin && <p>New here? <Link to="/register">Create an account</Link></p>}
    </main>
  );
}
