import { useEffect, useRef } from "react";
import { Bell, FileText } from "@phosphor-icons/react";
import face from "./woman-face.svg";
import { travel } from "./travel";

// One application travels from the applicant to the company as the page scrolls
export default function Journey() {
  const run = useRef(null);
  useEffect(() => travel(run.current), []);

  return (
    <section className="trip">
      <div className="run" ref={run}>
        <div className="stage wrap">
          <div className="trip-head">
            <h2>From your profile to the interview</h2>
            <p>Scroll to follow one application from the applicant to the company.</p>
          </div>
          <div className="map">
            <svg className="road" aria-hidden="true"><path className="dash" /><path className="done" /></svg>
            <ol>
              <li>
                <h3>Applicant</h3>
                <p>Fills in one profile</p>
                <div className="scene">
                  <div className="who-line">
                    <img className="face" src={face} alt="" />
                    <div><b>Nusrat Jahan</b><ul className="known"><li>Python</li><li>DSA</li></ul></div>
                  </div>
                  <div className="ping"><Bell size={18} weight="bold" aria-hidden="true" />Interview date received</div>
                </div>
              </li>
              <li>
                <h3>Hiring post</h3>
                <p>Shows how well the job fits</p>
                <div className="scene">
                  <b>Python intern</b>
                  <small>Part-time, 15,000 BDT a month</small>
                  <div className="fit"><i /><i /></div>
                  <small className="late">2 of 2 skills match</small>
                </div>
              </li>
              <li>
                <h3>Apply</h3>
                <p>Profile and resume go together</p>
                <div className="scene pack">
                  <span className="paper">Profile</span>
                  <span className="paper">Resume</span>
                  <span className="apply"><em>Apply</em><em>Applied</em></span>
                </div>
              </li>
              <li>
                <h3>Company</h3>
                <p>Receives the application</p>
                <div className="scene">
                  <div className="who-line arrives">
                    <img className="face" src={face} alt="" />
                    <div><b>Nusrat Jahan</b><small>New applicant for Python intern</small></div>
                  </div>
                </div>
              </li>
              <li>
                <h3>Document check</h3>
                <p>Opens what the applicant shared</p>
                <ul className="scene docs"><li>Resume</li><li>Academic transcript</li><li>Certificate</li></ul>
              </li>
              <li>
                <h3>Interview date</h3>
                {/* Remove this tag when interview scheduling is live */}
                <span className="soon">Coming soon</span>
                <p>Sets a date, online or live</p>
                <div className="scene cal">
                  <div className="days" aria-hidden="true">
                    {Array.from({ length: 14 }, (_, i) => <i key={i} className={i === 9 ? "pick" : undefined} />)}
                  </div>
                  <div className="modes"><span>Online</span><span>Live</span></div>
                </div>
              </li>
            </ol>
            <div className="rider" aria-hidden="true">
              <img src={face} alt="" />
              <span className="rider-doc"><FileText size={17} weight="bold" /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
