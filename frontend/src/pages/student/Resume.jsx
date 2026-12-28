import { student } from "../../api";
import ResumeLink from "../../components/ResumeLink";
import { FileButton, Panel } from "../../components/ui";
import { useData } from "../../data";

export default function Resume() {
  const { profile, act } = useData();
  const { uploaded, generated } = profile.resume;
  return (
    <div className="columns">
      <Panel title="Your PDF">
        <p className="dim">{uploaded ? "Companies you apply to can open this file." : "Upload a PDF of up to 5 MB. Only companies you apply to can open it."}</p>
        <div className="row">
          {uploaded && <ResumeLink studentId={profile._id}>Open PDF</ResumeLink>}
          <FileButton label={uploaded ? "Replace PDF" : "Upload PDF"} accept="application/pdf" onPick={(file) => act(() => student.uploadResume(file), "Resume uploaded")} />
        </div>
      </Panel>
      <Panel
        title="Made from your profile"
        action={<button className="btn" onClick={() => act(student.generateResume, "Resume made")}>{generated ? "Make again" : "Make resume"}</button>}
      >
        {generated ? <pre className="resume">{generated}</pre> : <p className="dim">No PDF? Make a simple text resume from your education, skills and experience.</p>}
      </Panel>
    </div>
  );
}
