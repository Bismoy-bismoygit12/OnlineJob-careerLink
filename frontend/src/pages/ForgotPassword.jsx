import { useState } from "react";
import { Link, Navigate } from "react-router";
import { auth } from "../api";
import { homeFor, useAuth } from "../auth";
import AuthFrame from "../components/AuthFrame";

// Kept for this tab: phones may reload the page while the person is in their email app.
const WAITING_KEY = "careerlink_reset";

export default function ForgotPassword() {
  const { user } = useAuth();
  const [email, setEmail] = useState(() => sessionStorage.getItem(WAITING_KEY) ?? "");
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState(null); // { text, bad }
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const wait = (address) => {
    if (address) sessionStorage.setItem(WAITING_KEY, address);
    else sessionStorage.removeItem(WAITING_KEY);
    setEmail(address);
    setMessage(null);
  };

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

  const submit = (work) => (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(() => work(data));
  };

  const note = message && <p role={message.bad ? "alert" : "status"} className={message.bad ? "bad-text" : "dim"}>{message.text}</p>;

  if (done) {
    return (
      <AuthFrame title="Password changed">
        <p>Log in with your new password. Every device that was logged in is logged out.</p>
        <Link className="btn primary" to="/login">Go to log in</Link>
      </AuthFrame>
    );
  }

  if (!email) {
    return (
      <AuthFrame key="email" title="Forgot password">
        <p className="dim">Type the Gmail address of your account. We send a code to it, and you choose a new password.</p>
        <form
          className="form"
          onSubmit={submit(async (data) => {
            await auth.forgotPassword(data.email);
            wait(data.email);
          })}
        >
          <label className="field">Gmail address <input name="email" type="email" autoComplete="username" autoFocus required /></label>
          {note}
          <button className="btn primary wide" disabled={busy}>Send code</button>
        </form>
        <p><Link to="/login">Back to log in</Link></p>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame key="code" title="Choose a new password">
      <p className="dim">If {email} has an account, an 8-digit code is on its way. If it is not there in a minute, look in Spam.</p>
      <form
        className="form"
        onSubmit={submit(async (data) => {
          await auth.resetPassword({ email, ...data });
          sessionStorage.removeItem(WAITING_KEY);
          setDone(true);
        })}
      >
        <label className="field">
          8-digit code
          <input name="code" className="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4} ?[0-9]{4}" title="8 digits" maxLength={9} autoFocus required />
        </label>
        <label className="field">New password, at least 8 characters <input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        {note}
        <button className="btn primary wide" disabled={busy}>Change password</button>
      </form>
      <div className="tools">
        <button
          type="button" className="btn" disabled={busy}
          onClick={() => run(async () => {
            await auth.forgotPassword(email);
            setMessage({ text: "If a minute has passed since the last one, a new code is on its way. Use the newest." });
          })}
        >Send a new code</button>
        <button type="button" className="btn" onClick={() => wait("")}>Change address</button>
      </div>
    </AuthFrame>
  );
}
