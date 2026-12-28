import { useState } from "react";
import { account } from "../api";
import { useAuth } from "../auth";
import { useData } from "../data";
import { ConfirmButton, Form, Panel, Sheet } from "./ui";

// The login of an applicant or a company
export default function Security() {
  const { act } = useData();
  const { signIn } = useAuth();
  const [changing, setChanging] = useState(false);
  // The server ends every login, this one too, and answers with a new one for this device
  const renew = (call) => async () => signIn(await call());

  async function save({ current, password, again }) {
    const change = async () => {
      if (password !== again) throw new Error("The two new passwords are not the same");
      await renew(() => account.changePassword({ current, password }))();
    };
    if (await act(change, "Password changed")) setChanging(false);
  }

  return (
    <Panel title="Login and security">
      <div className="stack">
        <p className="dim">Changing your password also logs out every other phone and computer.</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => setChanging(true)}>Change password</button>
          <ConfirmButton
            className="btn" label="Log out other devices" title="Log out other devices?" text="You stay logged in here. Everywhere else needs your password again."
            onConfirm={() => act(renew(account.endOtherSessions), "Other devices are logged out")}
          />
        </div>
      </div>
      {changing && (
        <Sheet small title="Change password" onClose={() => setChanging(false)}>
          <Form
            submitLabel="Change password" onCancel={() => setChanging(false)} onSubmit={save}
            fields={[
              { name: "current", label: "Current password", type: "password", autoComplete: "current-password", required: true },
              { name: "password", label: "New password, at least 8 characters", type: "password", autoComplete: "new-password", minLength: 8, required: true },
              { name: "again", label: "New password again", type: "password", autoComplete: "new-password", required: true },
            ]}
          />
        </Sheet>
      )}
    </Panel>
  );
}
