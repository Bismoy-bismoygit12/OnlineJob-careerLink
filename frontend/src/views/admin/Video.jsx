"use client";

import { admin } from "../../api";
import { ConfirmButton, Form, Panel } from "../../components/ui";
import { useData } from "../../data";
import { timeAgo } from "../../lib";

export default function Video() {
  const { video, act } = useData();
  const saved = video && !video.needsKey;
  const secret = { type: "password", autoComplete: "new-password", required: !saved, placeholder: saved ? "Saved. Leave empty to keep it" : undefined };
  return (
    <Panel
      className="narrow" title="LiveKit"
      action={saved && <button className="btn" onClick={() => act(admin.testVideo, "LiveKit works", { reloadOnError: true })}>Test</button>}
    >
      <div className="stack">
        <p className="dim">
          Runs the video calls for online interviews. Make a project in <a href="https://cloud.livekit.io" target="_blank" rel="noreferrer">LiveKit Cloud</a>,
          open Settings, then API keys, and copy the three values here. To change the key, enter the new key and its secret together.
        </p>
        {!video && <p>No keys yet. Companies can only set interviews in person.</p>}
        {video?.needsKey && <p className="bad-text">The saved keys cannot be read any more. Enter them again.</p>}
        {video?.lastError ? <p className="bad-text">Last test failed {timeAgo(video.lastCheckedAt)}: {video.lastError}</p>
          : video?.lastCheckedAt && <p className="dim">Last test worked {timeAgo(video.lastCheckedAt)}</p>}
        <Form
          key={video ? "saved" : "new"} submitLabel="Save" values={{ serverUrl: video?.serverUrl }}
          onSubmit={(data) => act(() => admin.saveVideo(data), "Saved. Press Test to check it.")}
          fields={[
            { name: "serverUrl", label: "Server URL", required: true, placeholder: "wss://your-project.livekit.cloud" },
            { name: "apiKey", label: "API key", ...secret },
            { name: "apiSecret", label: "API secret", ...secret },
          ]}
        />
        {video && (
          <div className="row"><ConfirmButton label="Delete keys" title="Delete the LiveKit keys?" text="Nobody can join a video interview until you enter new keys. Interview dates stay." onConfirm={() => act(admin.deleteVideo, "Keys deleted")} /></div>
        )}
      </div>
    </Panel>
  );
}
