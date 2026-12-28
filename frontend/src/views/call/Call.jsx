"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Microphone, MicrophoneSlash, PhoneDisconnect, Screencast, VideoCamera, VideoCameraSlash } from "@phosphor-icons/react";
import { createLocalAudioTrack, createLocalVideoTrack, DisconnectReason, Room, RoomEvent, Track } from "livekit-client";
import { interviews } from "../../api";
import { useAuth } from "../../auth";
import { callState, useNow } from "../../components/Interview";
import { Orb } from "../../components/ui";
import { formatDateTime } from "../../lib";
import { useQuery } from "../../navigation";

const deviceProblem = (error, device) =>
  ({
    NotAllowedError: `Your browser blocks the ${device}. Allow it in the address bar, then turn it on here.`,
    NotFoundError: `No ${device} was found.`,
    NotReadableError: `Another app is using the ${device}. Close it, then turn it on here.`,
  })[error?.name] ?? `The ${device} did not start. Your browser may not support it here.`;

const DEVICES = {
  camera: { create: createLocalVideoTrack, source: Track.Source.Camera, On: VideoCamera, Off: VideoCameraSlash },
  microphone: { create: createLocalAudioTrack, source: Track.Source.Microphone, On: Microphone, Off: MicrophoneSlash },
};

export default function Call() {
  const applicationId = useQuery()[0].get("id");
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const back = user.role === "company" ? `/company/applicants?open=${applicationId}` : "/applications";

  useEffect(() => {
    interviews.get(applicationId).then(setInfo, (e) => setError(e.message));
  }, [applicationId]);

  return (
    <main className="call">
      {error ? (
        <div className="empty">
          <h1>This call did not open</h1>
          <p className="dim">{error}</p>
          <Link className="btn" href={back}>Go back</Link>
        </div>
      ) : info ? <Meeting applicationId={applicationId} info={info} back={back} /> : <p className="dim center">Loading</p>}
    </main>
  );
}

function Meeting({ applicationId, info, back }) {
  const [room, setRoom] = useState(null);
  const [tracks, setTracks] = useState({}); // the camera and microphone before joining
  const [problem, setProblem] = useState("");
  const [ended, setEnded] = useState("");
  const [busy, setBusy] = useState(false);
  const [, redraw] = useState(0);
  const mine = useRef({ tracks: {}, room: null, gone: false }); // what to switch off when leaving the page
  const state = callState(info, useNow());

  async function start(device) {
    try {
      const track = await DEVICES[device].create();
      if (mine.current.gone) return track.stop();
      mine.current.tracks[device]?.stop();
      mine.current.tracks[device] = track;
      setTracks({ ...mine.current.tracks });
    } catch (e) {
      setProblem(deviceProblem(e, device));
    }
  }

  useEffect(() => {
    const own = mine.current;
    own.gone = false;
    // One after the other, so the browser asks one question at a time
    (async () => {
      await start("camera");
      if (!own.gone) await start("microphone");
    })();
    return () => {
      own.gone = true;
      for (const track of Object.values(own.tracks)) track.stop();
      own.tracks = {};
      own.room?.disconnect();
    };
  }, []);

  async function toggle(device) {
    setProblem("");
    try {
      if (room) {
        const own = room.localParticipant;
        if (device === "camera") await own.setCameraEnabled(!own.isCameraEnabled);
        else await own.setMicrophoneEnabled(!own.isMicrophoneEnabled);
      } else if (tracks[device]) {
        await (tracks[device].isMuted ? tracks[device].unmute() : tracks[device].mute());
      } else await start(device);
    } catch (e) {
      setProblem(deviceProblem(e, device));
    }
    redraw((n) => n + 1);
  }

  async function share() {
    setProblem("");
    try {
      await room.localParticipant.setScreenShareEnabled(!room.localParticipant.isScreenShareEnabled);
    } catch (e) {
      if (e.name !== "NotAllowedError") setProblem("Screen sharing did not start.");
    }
  }

  async function join() {
    setBusy(true);
    setProblem("");
    setEnded("");
    const next = new Room({ adaptiveStream: true, dynacast: true });
    try {
      const { serverUrl, token } = await interviews.join(applicationId);
      const changed = () => redraw((n) => n + 1);
      for (const event of [
        RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed,
        RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished,
        RoomEvent.ConnectionStateChanged, RoomEvent.AudioPlaybackStatusChanged,
      ]) next.on(event, changed);

      await next.connect(serverUrl, token).catch(() => {
        throw new Error("Could not connect to the call. Check your internet and try again.");
      });
      if (mine.current.gone) return next.disconnect();
      // Only from here on: a failed first connection is reported above
      next.on(RoomEvent.Disconnected, (reason) => {
        mine.current.room = null;
        mine.current.tracks = {}; // the room has stopped them
        if (mine.current.gone) return;
        setTracks({});
        setRoom(null);
        setEnded(
          { [DisconnectReason.CLIENT_INITIATED]: "You left the call.", [DisconnectReason.DUPLICATE_IDENTITY]: "You joined this call in another tab or on another device." }[reason] ??
            "The connection to the call was lost."
        );
      });
      mine.current.room = next;
      setRoom(next);
      for (const track of Object.values(mine.current.tracks)) await next.localParticipant.publishTrack(track);
    } catch (e) {
      if (!mine.current.gone) setProblem(e.message);
    } finally {
      setBusy(false);
    }
  }

  const buttons = (
    <>
      {Object.entries(DEVICES).map(([device, { source, On, Off }]) => {
        const on = room ? isLive(room.localParticipant, source) : Boolean(tracks[device] && !tracks[device].isMuted);
        const label = `Turn ${on ? "off" : "on"} ${device}`;
        return (
          <button key={device} type="button" className={on ? "round" : "round off"} aria-label={label} title={label} onClick={() => toggle(device)}>
            {on ? <On weight="fill" /> : <Off weight="fill" />}
          </button>
        );
      })}
    </>
  );

  if (ended) {
    return (
      <div className="empty">
        <h1>{ended}</h1>
        <p className="dim">{state === "open" ? "You can join again while the interview is on." : "This interview is over."}</p>
        <div className="row middle">
          <Link className="btn" href={back}>Go back</Link>
          {/* Loading the page again asks for the camera again */}
          {state === "open" && <button type="button" className="btn primary" onClick={() => location.reload()}>Join again</button>}
        </div>
      </div>
    );
  }

  if (room) return <InCall room={room} info={info} problem={problem} buttons={buttons} onShare={share} />;

  return (
    <div className="lobby">
      <div>
        <h1>{info.jobTitle}</h1>
        <p className="dim">Interview with {info.withName}, {formatDateTime(info.startsAt)}, {info.minutes} minutes</p>
      </div>
      <div className="screen">
        {tracks.camera && !tracks.camera.isMuted ? <Video track={tracks.camera} mirror /> : <p className="dim">Your camera is off</p>}
        <div className="call-bar">{buttons}</div>
      </div>
      {problem && <p className="bad-text" role="alert">{problem}</p>}
      <div className="row">
        <Link className="btn" href={back}>Go back</Link>
        <button type="button" className="btn primary" disabled={busy || state !== "open"} onClick={join}>{busy ? "Joining" : "Join now"}</button>
      </div>
      {state === "early" && <p className="dim">You can join 15 minutes before the interview starts.</p>}
      {state === "over" && <p className="dim">This interview is over.</p>}
    </div>
  );
}

const publication = (participant, source) => participant?.getTrackPublication(source);
const isLive = (participant, source) => {
  const found = publication(participant, source);
  return Boolean(found?.track && !found.isMuted);
};

function InCall({ room, info, problem, buttons, onShare }) {
  const me = room.localParticipant;
  const [other] = room.remoteParticipants.values();
  const picture = [Track.Source.ScreenShare, Track.Source.Camera].find((source) => isLive(other, source));
  const sounds = other ? [...other.audioTrackPublications.values()].filter((p) => p.track) : [];
  const sharing = me.isScreenShareEnabled;
  return (
    <div className="meeting">
      <header>
        <strong>{info.withName}</strong> <span className="dim">{info.jobTitle}</span>
      </header>
      <div className="screen">
        {picture ? <Video track={publication(other, picture).track} whole={picture === Track.Source.ScreenShare} /> : (
          <div className="waiting">
            <Orb name={info.withName} size={96} />
            <p>{other ? `${info.withName} has the camera off` : `Waiting for ${info.withName} to join`}</p>
          </div>
        )}
        {isLive(me, Track.Source.Camera) && <div className="self"><Video track={publication(me, Track.Source.Camera).track} mirror /></div>}
        {other && !isLive(other, Track.Source.Microphone) && <p className="muted-note"><MicrophoneSlash weight="fill" aria-hidden="true" />Muted</p>}
        {sounds.map((p) => <Sound key={p.trackSid} track={p.track} />)}
      </div>
      <div className="call-notes" role="status">
        {room.state !== "connected" && <p>Connection is weak. Reconnecting.</p>}
        {!room.canPlaybackAudio && <button type="button" className="btn primary" onClick={() => room.startAudio()}>Turn on sound</button>}
        {problem && <p className="bad-text">{problem}</p>}
      </div>
      <div className="call-bar">
        {buttons}
        {navigator.mediaDevices?.getDisplayMedia && (
          <button type="button" className={sharing ? "round sharing" : "round"} aria-pressed={sharing} aria-label="Share screen" title={sharing ? "Stop sharing" : "Share screen"} onClick={onShare}>
            <Screencast weight="fill" />
          </button>
        )}
        <button type="button" className="btn leave" onClick={() => room.disconnect()}><PhoneDisconnect weight="fill" aria-hidden="true" />Leave</button>
      </div>
    </div>
  );
}

function useAttached(track) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    track.attach(element);
    return () => void track.detach(element);
  }, [track]);
  return ref;
}

function Video({ track, mirror, whole }) {
  return <video ref={useAttached(track)} className={`${mirror ? "mirror" : ""} ${whole ? "whole" : ""}`} autoPlay playsInline muted />;
}

const Sound = ({ track }) => <audio ref={useAttached(track)} autoPlay />;
