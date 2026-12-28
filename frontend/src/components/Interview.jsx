import { useEffect, useState } from "react";
import { Link } from "react-router";
import { VideoCamera } from "@phosphor-icons/react";
import { formatDateTime } from "../lib";

// Re-renders now and then, so a call opens and closes on the page without a reload
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export const callState = ({ opensAt, closesAt }, now) =>
  now < new Date(opensAt) ? "early" : now > new Date(closesAt) ? "over" : "open";

// The interview of one application, with the way into the call
export default function Interview({ applicationId, interview }) {
  const state = callState(interview, useNow());
  const { kind, startsAt, minutes, address, note } = interview;
  return (
    <div className="interview">
      <strong>{state === "over" ? "Interview was " : "Interview "}{formatDateTime(startsAt)}</strong>
      <small>{kind === "Online" ? "Online video call" : "In person"}, {minutes} minutes</small>
      {address && <p>{address}</p>}
      {note && <p className="prose dim">{note}</p>}
      {kind === "Online" && state === "open" && (
        <Link className="btn primary" to={`/interview/${applicationId}`}><VideoCamera weight="fill" aria-hidden="true" />Join video call</Link>
      )}
      {kind === "Online" && state === "early" && <small>The Join button shows here 15 minutes before.</small>}
    </div>
  );
}
