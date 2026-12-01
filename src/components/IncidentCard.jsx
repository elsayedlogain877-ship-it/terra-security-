import { TypeIcon, SeverityBadge, StatusBadge, DemoTag } from "./Badges.jsx";
import { TYPES, camOf, locationOf, floorOf, memberOf, fmtDateTime, rel } from "../incidents.js";

// Action buttons shared by the Emergency Center cards and the Incident Details page.
export function IncidentActions({ inc, onAct, onView }) {
  const open = inc.status !== "resolved";
  const next = inc.status === "new" ? "acknowledge" : inc.status === "acknowledged" ? "progress" : inc.status === "in_progress" ? "resolve" : null;
  const cls = (k) => "abtn" + (next === k ? " p" : "");
  return (
    <div className="acts">
      {onView && <button className="abtn" onClick={() => onView(inc.id)}>View Details</button>}
      {inc.status === "new" && <button className={cls("acknowledge")} onClick={() => onAct("acknowledge", inc)}>Acknowledge</button>}
      {open && <button className="abtn" onClick={() => onAct("assign", inc)}>{inc.assignee ? "Reassign" : "Assign Member"}</button>}
      {(inc.status === "new" || inc.status === "acknowledged") && (
        <button className={cls("progress")} onClick={() => onAct("progress", inc)}>Mark In Progress</button>
      )}
      {open && <button className={"abtn" + (next === "resolve" ? " p" : " d")} onClick={() => onAct("resolve", inc)}>Resolve Incident</button>}
    </div>
  );
}

export default function IncidentCard({ inc, onAct, onView }) {
  const c = camOf(inc);
  const m = memberOf(inc.assignee);
  return (
    <article className={"card inc " + inc.severity} aria-label={inc.id + " " + TYPES[inc.type].label}>
      <div className="inc-h">
        <TypeIcon type={inc.type} />
        <div style={{ minWidth: 0 }}>
          <span className="mono inc-id">{inc.id} {inc.demo && <DemoTag text="Demo" />}</span>
          <b>{TYPES[inc.type].label}</b>
        </div>
        <div className="inc-bs">
          <SeverityBadge v={inc.severity} />
          <StatusBadge v={inc.status} />
        </div>
      </div>
      <p className="inc-d">{inc.desc}</p>
      {inc.image && <img className="inc-img" src={inc.image} alt={"Incident " + inc.id} />}
      <div className="inc-m">
        <span>Camera<b>{c ? c.name : "Unknown"} · {inc.cam}</b></span>
        <span>Location<b>{locationOf(inc)} · {floorOf(inc)}</b></span>
        <span>Date and time<b>{fmtDateTime(inc.createdAt)} <em>({rel(inc.createdAt)})</em></b></span>
        <span>Assigned to<b>{m ? m.name : "Unassigned"}</b></span>
      </div>
      <IncidentActions inc={inc} onAct={onAct} onView={onView} />
    </article>
  );
}
