"use client";

import { useState } from "react";
import { Trash } from "@phosphor-icons/react";
import { admin } from "../../api";
import { ConfirmButton, Empty, Orb, Panel, Segments } from "../../components/ui";
import { useData } from "../../data";
import { formatDate } from "../../lib";

const stateOf = (c) => (!c.isActive ? "rejected" : c.isApproved ? "approved" : "pending");

export default function Companies() {
  const { companies, act } = useData();
  const count = (state) => companies.filter((c) => stateOf(c) === state).length;
  const [state, setState] = useState(count("pending") ? "pending" : "approved");
  const shown = companies.filter((c) => stateOf(c) === state);
  return (
    <>
      <div className="tools">
        <Segments
          label="Show" value={state} onChange={setState}
          options={[["pending", `Waiting ${count("pending")}`], ["approved", `Approved ${count("approved")}`], ["rejected", `Rejected ${count("rejected")}`]]}
        />
      </div>
      {shown.length ? (
        <Panel>
          <ul className="entries">
            {shown.map((c) => {
              const name = c.profile?.companyName ?? c.email;
              return (
                <li key={c._id}>
                  <Orb name={name} image={c.profile?.logo} />
                  <div>
                    <strong>{name}</strong>
                    <p className="dim">{c.email}, joined {formatDate(c.createdAt)}{c.profile?.address && `, ${c.profile.address}`}</p>
                  </div>
                  {state !== "approved" && <button className="btn primary" onClick={() => act(() => admin.approveCompany(c._id), `${name} approved`)}>Approve</button>}
                  {state !== "rejected" && (
                    <ConfirmButton label="Reject" title={`Reject ${name}?`} text="The company will not be able to log in. You can approve it again later." onConfirm={() => act(() => admin.rejectCompany(c._id), `${name} rejected`)} />
                  )}
                  <ConfirmButton
                    className="round" label="Delete company" title={`Delete ${name}?`}
                    text="The account, its jobs and all applications to them will be deleted for good."
                    onConfirm={() => act(() => admin.deleteUser(c._id), `${name} deleted`)}
                  ><Trash weight="fill" /></ConfirmButton>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : <Empty title={state === "pending" ? "No companies waiting" : `No ${state} companies`}>{state === "pending" ? "New sign-ups show here for you to approve." : "Companies show here once you decide on them."}</Empty>}
    </>
  );
}
