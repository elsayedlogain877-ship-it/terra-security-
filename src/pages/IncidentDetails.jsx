import { useRef } from "react";
import { IncidentActions } from "../components/IncidentCard.jsx";
import { ErrorState } from "../components/Empty.jsx";
import { DemoTag, SeverityBadge, StatusBadge, TypeIcon } from "../components/Badges.jsx";
import { TYPES, camOf, locationOf, floorOf, memberOf, fmtDateTime, fmtDur, rel, responseMs } from "../incidents.js";
import { ROOMS } from "../data.js";
import { readImage } from "../utils.js";

export default function IncidentDetails({ inc, id, backLabel, onBack, onAct, openCam, showOnMap, onImage, toast }) {
  const file = useRef();
  if (!inc) {
    return (
      <div className="pg">
        <button className="lnk" style={{ justifySelf: "start", alignSelf: "flex-start", padding: 0 }} onClick={onBack}>← Back to {backLabel}</button>
        <ErrorState title={`Incident ${id} was not found`} text="It may have been removed, or the ID is wrong." action={"Back to " + backLabel} onAction={onBack} />
      </div>
    );
  }
  const c = camOf(inc);
  const m = memberOf(inc.assignee);
  const resp = responseMs(inc);
  const pick = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      onImage(inc.id, await readImage(f));
      toast("Image attached to " + inc.id);
    } catch (err) {
      toast(err.message, "err");
    }
  };
  const rows = [
    ["Incident ID", inc.id],
    ["Type", TYPES[inc.type].label],
    ["Camera", c ? c.name : "Unknown"],
    ["Camera ID", inc.cam],
    ["Location", locationOf(inc)],
    ["Floor", floorOf(inc)],
    ["Date and time", fmtDateTime(inc.createdAt)],
    ["Assigned to", m ? m.name + " · " + m.role : "Unassigned"],
  ];

  return (
    <div className="pg det">
      <div className="span">
        <button className="lnk" style={{ padding: 0, marginBottom: 12 }} onClick={onBack}>← Back to {backLabel}</button>
        <div className="row">
          <div style={{ display: "flex", gap: 14, alignItems: "center", minWidth: 0 }}>
            <TypeIcon type={inc.type} size={52} />
            <div style={{ minWidth: 0 }}>
              <span className="k">Incident details {inc.demo && <DemoTag />}</span>
              <h1 style={{ fontSize: 30 }}>{inc.id}</h1>
              <p className="sub" style={{ margin: "2px 0 0" }}>{TYPES[inc.type].label} · {rel(inc.createdAt)}</p>
            </div>
          </div>
          <div className="inc-bs"><SeverityBadge v={inc.severity} /><StatusBadge v={inc.status} /></div>
        </div>
      </div>

      <div className="dcol">
        <div className="det-img">
          {inc.image ? (
            <img src={inc.image} alt={"Incident " + inc.id} />
          ) : (
            <div className="noimg">
              <div className="ico">▭</div>
              <b>No incident image</b>
              <span>No image was captured for this incident.</span>
            </div>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
        {inc.status !== "resolved" && (
          <button className="abtn" style={{ alignSelf: "flex-start" }} onClick={() => file.current.click()}>{inc.image ? "Replace image" : "Attach image"}</button>
        )}

        <div className="card">
          <span className="k mono" style={{ color: "var(--mut)" }}>Description</span>
          <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.5 }}>{inc.desc}</p>
        </div>

        <div className="kv" style={{ margin: 0 }}>
          {rows.map(([a, b]) => <div key={a}><small>{a}</small><b>{b}</b></div>)}
        </div>

        <div className="card">
          <span className="k mono" style={{ color: "var(--mut)" }}>Actions</span>
          {inc.status === "resolved" ? (
            <p className="sub" style={{ margin: "6px 0 0" }}>Resolved {fmtDateTime(inc.resolvedAt)}. No further actions.</p>
          ) : (
            <div style={{ marginTop: 10 }}><IncidentActions inc={inc} onAct={onAct} /></div>
          )}
          <div className="acts" style={{ marginTop: 10 }}>
            {c && <button className="abtn" onClick={() => openCam(c)}>▣ View camera</button>}
            {c && ROOMS[c.fl] && <button className="abtn" onClick={() => showOnMap(c.id)}>❖ Show on map</button>}
          </div>
        </div>
      </div>

      <div className="dcol">
        <div className="card">
          <div className="row" style={{ alignItems: "center" }}>
            <b style={{ fontSize: 17, fontWeight: 500 }}>Response timeline</b>
            <span className="mono" style={{ fontSize: 10, color: "var(--mut)" }}>
              {resp == null ? "Awaiting first action" : "First response " + fmtDur(resp)}
            </span>
          </div>
          <ol className="tl">
            {inc.timeline.map((t) => (
              <li key={t.id} className={t.kind}>
                <i />
                <b>{t.text}</b>
                {t.note && <span className="note-t">“{t.note}”</span>}
                <span>{t.actor} · {fmtDateTime(t.at)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
