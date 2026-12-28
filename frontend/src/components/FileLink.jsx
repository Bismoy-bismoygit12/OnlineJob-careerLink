import { useState } from "react";

// `load` resolves to the address of a private file, see fileUrls in api.js
export default function FileLink({ load, label, className = "btn", children }) {
  const [error, setError] = useState("");
  async function open() {
    // Opened before the download so pop-up blockers allow it
    const tab = window.open("", "_blank");
    try {
      const url = await load();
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
      <button type="button" className={className} aria-label={label} onClick={open}>{children}</button>
      {error && <p role="alert" className="bad-text">{error}</p>}
    </>
  );
}
