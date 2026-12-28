import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { auth } from "../api";
import { homeFor, useAuth } from "../auth";
import AuthFrame from "../components/AuthFrame";

export default function Login() {
  const { user, signIn } = useAuth();
  const from = useLocation().state?.from; // the page they wanted, with its ?open= part
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from ? `${from.pathname}${from.search}` : homeFor(user)} replace />;

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      signIn(await auth.login(data));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Log in">
      <form className="form" onSubmit={submit}>
        <fieldset className="segments">
          <legend>I am a</legend>
          <label><input type="radio" name="role" value="student" defaultChecked /><span>Applicant</span></label>
          <label><input type="radio" name="role" value="company" /><span>Company</span></label>
        </fieldset>
        <label className="field">Gmail address <input name="email" type="email" autoComplete="username" required /></label>
        <label className="field">Password <input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="bad-text">{error}</p>}
        <button className="btn primary wide" disabled={busy}>Log in</button>
      </form>
      <p><Link to="/forgot-password">Forgot password?</Link></p>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </AuthFrame>
  );
}
