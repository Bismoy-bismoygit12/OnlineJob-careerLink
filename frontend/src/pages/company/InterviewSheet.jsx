import { useState } from "react";
import { company } from "../../api";
import { Form, Segments, Sheet } from "../../components/ui";
import { INTERVIEW_KINDS, INTERVIEW_MINUTES } from "../../constants";
import { useData } from "../../data";
import { inputDateTime, interviewDone } from "../../lib";

export default function InterviewSheet({ application, name, onClose }) {
  const { video, act } = useData();
  const { interview } = application;
  const [kind, setKind] = useState(interview?.kind ?? (video.ready ? "Online" : "In person"));
  const online = kind === "Online";
  const blocked = online && !video.ready;

  async function save({ startsAt, ...values }) {
    const data = {
      ...values,
      kind,
      startsAt: new Date(startsAt).toISOString(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    if (await act(() => company.saveInterview(application._id, data), interviewDone("Interview saved"))) onClose();
  }

  return (
    <Sheet small title={`Interview with ${name}`} onClose={onClose}>
      <div className="stack">
        <Segments label="Interview type" options={INTERVIEW_KINDS.map((k) => [k, k])} value={kind} onChange={setKind} />
        {blocked ? <p className="bad-text">Video calls are not set up on CareerLink yet. Choose In person, or ask the CareerLink admin.</p>
          : online && <p className="dim">The video call is on CareerLink. You and the applicant both get a Join button 15 minutes before.</p>}
        {!blocked && (
          <Form
            submitLabel={interview ? "Save changes" : "Set interview"} onCancel={onClose} onSubmit={save}
            values={{ ...interview, startsAt: interview && inputDateTime(interview.startsAt), minutes: interview?.minutes ?? 30 }}
            fields={[
              { name: "startsAt", label: "Date and time", type: "datetime-local", required: true, min: inputDateTime(Date.now()) },
              { name: "minutes", label: "Length in minutes", type: "select", options: INTERVIEW_MINUTES },
              ...(online ? [] : [{ name: "address", label: "Address", required: true, maxLength: 255 }]),
              { name: "note", label: "Note for the applicant (optional)", type: "textarea", rows: 3, maxLength: 1000 },
            ]}
          />
        )}
      </div>
    </Sheet>
  );
}
