import { useState } from "react";
import { auth } from "../../api";
import { useAuth } from "../../auth";
import AuthFrame from "../../components/AuthFrame";

const INTRO = {
  line: "Approve companies and look after the people on CareerLink.",
  text: "Only the admin can log in here, with a password and a code from the authenticator app.",
};

export default function AdminLogin() {
  const { signIn } = useAuth();
  const [step, setStep] = useState(null); // { ticket, setup? } once the password is accepted
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (send) => async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await send(data);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const problem = error && <p role="alert" className="bad-text">{error}</p>;

  if (!step) {
    return (
      <AuthFrame key="password" title="Admin log in" intro={INTRO}>
        <form className="form" onSubmit={submit(async (data) => setStep(await auth.adminLogin(data)))}>
          <label className="field">Gmail address <input name="email" type="email" autoComplete="username" required /></label>
          <label className="field">Password <input name="password" type="password" autoComplete="current-password" required /></label>
          {problem}
          <button className="btn primary wide" disabled={busy}>Continue</button>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame key="code" title={step.setup ? "Set up your authenticator" : "Enter your code"} intro={INTRO}>
      {step.setup ? (
        <div className="otp-setup">
          <img src={step.setup.qr} width="176" height="176" alt="QR code for your authenticator app" />
          <div>
            <p>Open Google Authenticator, press + and scan this code. You only do this once.</p>
            <details>
              <summary>Cannot scan it?</summary>
              <p className="dim">Choose "Enter a setup key" in the app and type:</p>
              <code>{step.setup.secret.match(/.{1,4}/g).join(" ")}</code>
            </details>
          </div>
        </div>
      ) : (
        <p className="dim">Open Google Authenticator and type the 6-digit code for CareerLink Admin.</p>
      )}
      <form className="form" onSubmit={submit(async ({ code }) => signIn(await auth.adminVerify({ ticket: step.ticket, code })))}>
        <label className="field">
          6-digit code
          <input name="code" className="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{3} ?[0-9]{3}" title="6 digits" maxLength={7} autoFocus required />
        </label>
        {problem}
        <button className="btn primary wide" disabled={busy}>Log in</button>
      </form>
      <button type="button" className="btn" onClick={() => { setStep(null); setError(""); }}>Back</button>
    </AuthFrame>
  );
}
