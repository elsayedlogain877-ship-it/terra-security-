import Sheet from "./Sheet.jsx";
import PhotoPick from "./PhotoPick.jsx";
import AlertRow from "./AlertRow.jsx";
import Frame from "./Frame.jsx";
import { SeverityBadge, StatusBadge } from "./Badges.jsx";
import { CAMERAS, age, stat, camState, STATE_LABEL, STATUS_COLOR, FLOOR_NAMES, FEED_LABEL, captureTime, ROOMS, emergencyBy } from "../data.js";
import { phoneHref } from "../team.js";
import { TYPES, isActive, byPriority, fmtClock } from "../incidents.js";

export function AccountSheet({ user, onClose, saveUser, logout, toast }) {
  return (
    <Sheet k="Account" title={user.name} sub={user.email} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, margin: "20px 0 6px" }}>
        <PhotoPick
          photo={user.photo}
          onPick={(p) => {
            saveUser({ ...user, photo: p });
            toast("Photo updated");
          }}
          onError={toast}
        />
        {user.photo && (
          <button
            className="lnk"
            onClick={() => {
              saveUser({ ...user, photo: null });
              toast("Photo removed");
            }}
          >
            Remove photo
          </button>
        )}
      </div>
      <div className="kv">
        <div><small>Status</small><b style={{ color: "var(--ok)" }}>Signed in</b></div>
        <div><small>Member since</small><b>{new Date(user.since).toLocaleDateString()}</b></div>
      </div>
      <button className="btn gh" onClick={logout}>Log out</button>
    </Sheet>
  );
}

export function AlertsSheet({ open, incidents, onAck, ackAll, onOpen, onCenter, onSimulate, onNew, onClose }) {
  const list = [...incidents].sort((x, y) => y.createdAt - x.createdAt).slice(0, 8);
  return (
    <Sheet
      k="Alert log"
      title={open ? `${open} open alert${open > 1 ? "s" : ""}` : "No open alerts"}
      sub="Latest detections, newest first. Tap one to open its details."
      onClose={onClose}
    >
      <div style={{ margin: "10px 0 16px" }}>
        {list.map((a) => <AlertRow key={a.id} a={a} onDone={onAck} onOpen={onOpen} />)}
      </div>
      <div className="g2">
        <button className="btn gh" onClick={ackAll}>✓⃝ Acknowledge all</button>
        <button className="btn" onClick={onCenter}>Emergency Center</button>
      </div>
      {onNew && (
        <button className="btn gh" style={{ marginTop: 10 }} onClick={onNew}>
          ＋ New incident
        </button>
      )}
      {onSimulate && (
        <button className="btn red" style={{ marginTop: 10 }} onClick={onSimulate}>
          ⚠ Simulate a new critical detection
        </button>
      )}
      {onSimulate && (
        <p className="sub" style={{ fontSize: 11, marginTop: 8 }}>
          Demo only: adds one new critical incident, which raises the alarm panel and siren. Nothing arrives on its own while the
          app is open.
        </p>
      )}
    </Sheet>
  );
}

export function EmergencySheet({ onClose, onCall, inc }) {
  const cam = inc && CAMERAS.find((c) => c.id === inc.cam);
  const fire = emergencyBy("fire");
  return (
    <Sheet k="Emergency line" title="Call Fire brigade?" sub="Confirm the number before you dial." onClose={onClose}>
      <div className="card" style={{ display: "flex", gap: 14, alignItems: "center", margin: "16px 0", borderColor: "rgba(242,103,93,.4)" }}>
        <div className="ico" style={{ width: 52, height: 52, color: "var(--red)" }}>♨</div>
        <div>
          <b style={{ fontWeight: 500 }}>{fire.name}</b>
          <p className="sub" style={{ margin: "2px 0 6px", fontSize: 11 }}>{fire.desc}</p>
          <b style={{ fontSize: 30 }}>{fire.number}</b>
        </div>
      </div>
      {inc && (
        <div className="warn">
          <span className="k" style={{ color: "var(--amb)" }}>Latest {TYPES[inc.type].label.toLowerCase()} incident · {inc.id}</span>
          {cam ? cam.name : inc.cam} ({inc.cam}) · {inc.desc}
        </div>
      )}
      <a className="btn red" href={phoneHref(fire.number)} onClick={onCall}>☎ Call {fire.number} now</a>
      <button className="btn gh" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>
      <p className="sub" style={{ fontSize: 11, marginTop: 14 }}>
        Calls are logged in the activity feed. Only use this for a real emergency – if you are unsure, use “Call for assist” instead.
      </p>
    </Sheet>
  );
}

export function CameraSheet({ cam, flagged, incidents = [], onClose, onReport, onOpenIncident, onShowMap, toast }) {
  const st = camState(cam, flagged);
  const t = captureTime(cam);
  const related = incidents.filter((i) => i.cam === cam.id && isActive(i)).sort(byPriority);
  const hasPlan = !!ROOMS[cam.fl];
  const rows = [
    ["Camera", cam.name],
    ["Camera ID", cam.id],
    ["Zone", cam.zone],
    ["Floor", FLOOR_NAMES[cam.fl]],
    ["Status", STATE_LABEL[st]],
    ["Last frame", cam.age == null ? "None received" : age(cam.age)],
    ["Frame time", t ? fmtClock(t) : "—"],
    ["Feed type", cam.age == null ? "Offline" : "Static snapshot"],
    ["Resolution", "1080p"],
    ["Link", cam.age == null ? "No signal" : "Reporting"],
  ];
  return (
    <Sheet k="Camera inspector" title={cam.age == null ? "Camera offline" : "Last captured frame"} sub={FEED_LABEL + ". Nothing here is a live video stream."} onClose={onClose}>
      <div style={{ marginTop: 16 }}><Frame c={cam} big cap /></div>
      {cam.age == null && (
        <div className="warn" style={{ borderColor: "rgba(242,103,93,.4)", background: "rgba(242,103,93,.08)" }}>
          <span className="k" style={{ color: "var(--red)" }}>No signal</span>
          This camera has not sent a frame. The last known state is unavailable. Check power and network, then flag it for maintenance.
        </div>
      )}
      <div className="kv">
        {rows.map(([a, b]) => (
          <div key={a}>
            <small>{a}</small>
            <b style={a === "Last frame" || a === "Status" ? { color: STATUS_COLOR[stat(cam)] } : null}>{b}</b>
          </div>
        ))}
      </div>
      <span className="lbl" style={{ marginTop: 4 }}>Active incidents on this camera</span>
      {related.length ? (
        related.map((i) => (
          <button key={i.id} className="rel" onClick={() => onOpenIncident(i.id)}>
            <span className="mono">{i.id}</span>
            <b>{TYPES[i.type].label}</b>
            <SeverityBadge v={i.severity} />
            <StatusBadge v={i.status} />
          </button>
        ))
      ) : (
        <p className="sub" style={{ margin: "0 0 4px" }}>None. This camera has no open incidents.</p>
      )}
      <div className="g2" style={{ marginTop: 14 }}>
        <button className="btn" onClick={() => toast(cam.age == null ? cam.id + " is not reporting" : "No newer frame available (demo snapshots)", cam.age == null ? "err" : undefined)}>⟳ Refresh frame</button>
        <button className="btn gh" onClick={() => onReport(cam.id)}>{flagged.includes(cam.id) ? "⚑ Flagged" : "⚑ Report"}</button>
      </div>
      {hasPlan && <button className="btn gh" style={{ marginTop: 10 }} onClick={() => onShowMap(cam.id)}>❖ Show on map</button>}
    </Sheet>
  );
}

const REASONS = ["Frame is frozen", "Housing is loose", "Blurry or out of focus", "Wrong angle after cleaning"];

export function ReportSheet({ rep, setRep, onClose, onFlag }) {
  return (
    <Sheet z={60} k="Maintenance" title="Report a camera issue" sub="Flagging a camera takes it out of the “connected” count." onClose={onClose}>
      <span className="lbl">Camera</span>
      <div className="chips" style={{ flexWrap: "wrap" }}>
        {CAMERAS.map((c) => (
          <button key={c.id} className={"chip" + (rep.cam === c.id ? " on" : "")} onClick={() => setRep({ ...rep, cam: c.id })}>
            {c.id}
          </button>
        ))}
      </div>
      <span className="lbl">What is wrong?</span>
      <div className="chips" style={{ flexWrap: "wrap" }}>
        {REASONS.map((w) => (
          <button key={w} className={"chip" + (rep.why === w ? " on" : "")} onClick={() => setRep({ ...rep, why: w })}>
            {w}
          </button>
        ))}
      </div>
      <button className="btn" style={{ marginTop: 22 }} onClick={onFlag}>⚑ Flag for maintenance</button>
    </Sheet>
  );
}
