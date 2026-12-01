import { useState } from "react";
import Sheet from "./Sheet.jsx";
import { TypeIcon, SeverityBadge } from "./Badges.jsx";
import { TEAM, initials } from "../team.js";
import { TYPES, memberOf, camOf } from "../incidents.js";
import { downloadText, copyText } from "../utils.js";

export function AssignSheet({ inc, onPick, onClose }) {
  const cur = memberOf(inc.assignee);
  return (
    <Sheet k={inc.id} title={cur ? "Reassign incident" : "Assign a team member"} sub="Choose who responds. The assignment is added to the incident timeline." onClose={onClose}>
      <div style={{ margin: "14px 0 4px" }}>
        {TEAM.map((m) => (
          <button key={m.id} className={"member" + (cur && cur.id === m.id ? " on" : "")} onClick={() => onPick(m)}>
            <div className="ico">{initials(m.name)}</div>
            <div style={{ flex: 1, textAlign: "left" }}><b>{m.name}</b><span>{m.role}{m.title ? " · " + m.title : ""}{m.active === false ? " · Disabled" : ""}</span></div>
            {cur && cur.id === m.id && <span className="bdg ss-in_progress">Assigned</span>}
          </button>
        ))}
      </div>
      <p className="sub" style={{ fontSize: 11 }}>Demo roster with sample names. It is not connected to real staff accounts.</p>
      <button className="btn gh" style={{ marginTop: 12 }} onClick={onClose}>Cancel</button>
    </Sheet>
  );
}

export function ResolveSheet({ inc, onConfirm, onClose }) {
  const [note, setNote] = useState("");
  const c = camOf(inc);
  return (
    <Sheet z={70} k="Confirm" title={"Resolve " + inc.id + "?"} sub="This closes the incident. A resolved incident can no longer be changed." onClose={onClose}>
      <div className="card" style={{ display: "flex", gap: 12, alignItems: "center", margin: "16px 0" }}>
        <TypeIcon type={inc.type} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ fontWeight: 500 }}>{TYPES[inc.type].label}</b>
          <p className="sub" style={{ margin: "2px 0 0", fontSize: 12 }}>{c ? c.name : inc.cam} · {inc.cam}</p>
        </div>
        <SeverityBadge v={inc.severity} />
      </div>
      <label>
        <span className="lbl" style={{ marginTop: 0 }}>Resolution note (optional)</span>
        <textarea className="fld" rows={3} maxLength={240} placeholder="What was done?" value={note} onChange={(e) => setNote(e.target.value)} style={{ resize: "vertical" }} />
      </label>
      <button className="btn" style={{ marginTop: 18 }} onClick={() => onConfirm(note.trim())}>✓ Resolve incident</button>
      <button className="btn gh" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>
    </Sheet>
  );
}

export function ExportSheet({ csv, count, filtered, onClose, toast }) {
  const lines = csv.replace("\uFEFF", "").split("\r\n");
  const name = "terra-incidents-" + new Date().toISOString().slice(0, 10) + ".csv";
  return (
    <Sheet k="Export" title="Export CSV report" sub={`${count} incident${count === 1 ? "" : "s"}${filtered ? " matching your current filters" : ""}. Demo incidents are marked "Demo data" in the file.`} onClose={onClose}>
      <span className="lbl">Preview (first {Math.min(4, lines.length)} lines)</span>
      <pre className="csvp" tabIndex={0}>{lines.slice(0, 4).join("\n")}</pre>
      <div className="g2" style={{ marginTop: 16 }}>
        <button
          className="btn"
          onClick={() => {
            if (downloadText(name, csv)) toast(`${name} downloaded`);
            else toast("Download was blocked. Use Copy instead.", "err");
          }}
        >
          ⤓ Download CSV
        </button>
        <button
          className="btn gh"
          onClick={async () => ((await copyText(csv)) ? toast("CSV copied to clipboard") : toast("Could not copy. Select the text above instead.", "err"))}
        >
          ⧉ Copy CSV
        </button>
      </div>
      <p className="sub" style={{ fontSize: 11, marginTop: 12 }}>File name: <span className="mono">{name}</span>. If your browser blocks downloads in this view, use Copy and paste into a spreadsheet.</p>
    </Sheet>
  );
}

export function ActivitySheet({ acts, onClose }) {
  return (
    <Sheet k="Activity log" title="Recent activity" sub="Everything done in this session, newest first." onClose={onClose}>
      <div style={{ margin: "10px 0 4px" }}>
        {acts.map((a, i) => (
          <div className="li" key={i}>
            <div className="ico" style={{ width: 34, height: 34, fontSize: 14 }}>⛨</div>
            <div><b>{a[0]}</b><span>{a[1]}</span></div>
            <em>{a[2]}</em>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function TeamSheet({ incidents, onClose }) {
  return (
    <Sheet
      k="Security team"
      title={TEAM.length === 1 ? "Security team" : TEAM.length + " team members"}
      sub="Demo roster. No individual staff are listed."
      onClose={onClose}
    >
      <div style={{ margin: "14px 0 4px" }}>
        {TEAM.map((m) => {
          const mine = incidents.filter((i) => i.assignee === m.id && i.status !== "resolved").length;
          return (
            <div key={m.id} className="member" style={{ cursor: "default" }}>
              <div className="ico">{initials(m.name)}</div>
              <div style={{ flex: 1, textAlign: "left" }}><b>{m.name}</b><span>{m.role}{m.title ? " · " + m.title : ""}</span></div>
              <span className="mono" style={{ fontSize: 10, color: "var(--mut)" }}>{mine} open</span>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
