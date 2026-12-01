import { useState } from "react";
import Sheet from "./Sheet.jsx";
import { CAMERAS } from "../data.js";
import { TYPES, SEVERITIES } from "../incidents.js";

// Administrators can raise an incident by hand. It goes through the same
// pipeline as a detection: it appears in the portal, raises the alarm when it is
// critical, and is added to the notification inbox.
export default function NewIncidentSheet({ onClose, onCreate }) {
  const [f, setF] = useState({ type: "fire", severity: "high", cam: "CAM-03", desc: "" });
  const [err, setErr] = useState("");

  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    setErr("");
  };

  const submit = () => {
    if (f.desc.trim().length < 6) return setErr("Describe what was seen (at least 6 characters).");
    onCreate({ ...f, desc: f.desc.trim() });
  };

  return (
    <Sheet
      k="Control room"
      title="New incident"
      sub="Raise an incident manually. It is delivered to the Security Portal and the alert log."
      onClose={onClose}
    >
      <div style={{ display: "grid", gap: 12, margin: "16px 0 4px" }}>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Type</span>
          <select className="fld" value={f.type} onChange={set("type")}>
            {Object.entries(TYPES).map(([k, t]) => (
              <option key={k} value={k}>{t.label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Severity</span>
          <select className="fld" value={f.severity} onChange={set("severity")}>
            {Object.entries(SEVERITIES).map(([k, s]) => (
              <option key={k} value={k}>{s.label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Location (camera)</span>
          <select className="fld" value={f.cam} onChange={set("cam")}>
            {CAMERAS.map((c) => (
              <option key={c.id} value={c.id}>{c.id} · {c.name} · {c.zone}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>What happened</span>
          <textarea
            className="fld"
            rows={3}
            maxLength={240}
            placeholder="Short description of the incident"
            value={f.desc}
            onChange={set("desc")}
            style={{ resize: "vertical" }}
          />
        </label>
      </div>
      {err && <p className="err">{err}</p>}
      <button className="btn" style={{ marginTop: 16 }} onClick={submit}>Create incident</button>
      <button className="btn gh" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>
      <p className="sub" style={{ fontSize: 11, marginTop: 12 }}>
        Critical incidents raise the alarm panel and siren for everyone signed in. Demo data — nothing leaves this browser.
      </p>
    </Sheet>
  );
}
