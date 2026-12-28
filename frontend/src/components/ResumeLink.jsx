import { useState } from "react";
import { resumeUrl } from "../api";

export default function ResumeLink({ studentId, children }) {
  const [error, setError] = useState("");
  async function open() {
    // Opened before the download so pop-up blockers allow it
    const tab = window.open("", "_blank");
    try {
      const url = await resumeUrl(studentId);
      if (tab) tab.location = url;
      else window.location = url;
      setError("");
    } catch (e) {
      tab?.close();
      setError(e.message);
    }
  }
  return (
    <>
      <button type="button" className="btn" onClick={open}>{children}</button>
      {error && <p role="alert" className="bad-text">{error}</p>}
    </>
  );
}
