import { useState } from "react";
import Frame from "../components/Frame.jsx";
import PageHead, { RefreshBtn } from "../components/PageHead.jsx";
import { SeverityBadge, StatusBadge } from "../components/Badges.jsx";
import { CAMERAS, ROOMS, DOTS, FLOOR_NAMES, camById, camState, stat, STATUS_COLOR, STATE_LABEL, captureTime, age } from "../data.js";
import { TYPES, isActive, byPriority, fmtClock } from "../incidents.js";
import { useRefresh } from "../utils.js";

export default function MapTab({ openCam, incidents, flagged, focus, openIncident, goCameras, toast }) {
  const focusCam = focus ? camById(focus) : null;
  const [fl, setFl] = useState(focusCam && ROOMS[focusCam.fl] ? focusCam.fl : "G");
  const [sel, setSel] = useState(focusCam ? focusCam.id : null);
  const [busy, refresh] = useRefresh();

  const planned = Object.keys(ROOMS); // only floors that really have a plan
  const unplanned = [...new Set(CAMERAS.map((c) => c.fl))].filter((k) => !ROOMS[k]);
  const zones = [...new Set(CAMERAS.filter((c) => c.fl === fl).map((c) => c.zone))];
  const sc = sel && camById(sel);

  // Cameras that have at least one open incident
  const active = incidents.filter(isActive).sort(byPriority);
  const hot = new Map();
  active.forEach((i) => hot.set(i.cam, [...(hot.get(i.cam) || []), i]));
  const scInc = sc ? hot.get(sc.id) || [] : [];
  const hotOnFloor = (DOTS[fl] || []).filter(([id]) => hot.has(id)).length;

  return (
    <div className="pg mapp">
      <PageHead k="Site map" title="Site map" sub="Tap a camera dot to see its details and last frame.">
        <RefreshBtn busy={busy} onClick={() => refresh(() => toast("Map refreshed · camera positions come from the saved plan"))} />
      </PageHead>

      <div className="chips" role="group" aria-label="Choose floor">
        {planned.map((k) => (
          <button
            key={k}
            className={"chip" + (fl === k ? " on" : "")}
            aria-pressed={fl === k}
            onClick={() => {
              setFl(k);
              setSel(null);
            }}
          >
            {FLOOR_NAMES[k]}
            <em>{(DOTS[k] || []).length}</em>
          </button>
        ))}
      </div>

      <div className="floor" key={fl}>
        <div className="plan">
          {ROOMS[fl].map(([n, x, y, w, h, d]) => (
            <div key={n} className={"rm" + (d ? " dm" : "")} style={{ left: x + "%", top: y + "%", width: w + "%", height: h + "%" }}>
              {n}
            </div>
          ))}
          {DOTS[fl].map(([id, x, y]) => {
            const c = camById(id);
            return (
              <button
                key={id}
                className={"dot" + (sel === id ? " sel" : "") + (hot.has(id) ? " al" : "")}
                style={{ left: x + "%", top: y + "%", background: STATUS_COLOR[stat(c)] }}
                onClick={() => setSel(id)}
                aria-label={`${id} ${c.name}, ${STATE_LABEL[camState(c, flagged)]}${hot.has(id) ? ", has an active incident" : ""}`}
                aria-pressed={sel === id}
                title={`${id} · ${c.name}`}
              />
            );
          })}
        </div>
        <div className="lg2" aria-label="Map legend">
          <span style={{ "--c": "var(--ok)" }}>FRESH</span>
          <span style={{ "--c": "var(--amb)" }}>STALE</span>
          <span style={{ "--c": "#7b857e" }}>OFFLINE</span>
          <span className="ring">ACTIVE INCIDENT</span>
          <span style={{ marginLeft: "auto" }}>{hotOnFloor ? hotOnFloor + " ON THIS FLOOR" : "TAP TO INSPECT"}</span>
        </div>
      </div>

      {sc ? (
        <div className="card mapsel">
          <div className="cam" style={{ padding: 0, cursor: "pointer" }} onClick={() => openCam(sc)}>
            <Frame c={sc} cap />
          </div>
          <div className="kv" style={{ marginBottom: 10 }}>
            <div><small>Camera</small><b>{sc.name}</b></div>
            <div><small>ID · Floor</small><b>{sc.id} · {FLOOR_NAMES[sc.fl]}</b></div>
            <div><small>Status</small><b style={{ color: STATUS_COLOR[stat(sc)] }}>{STATE_LABEL[camState(sc, flagged)]}</b></div>
            <div><small>Last frame</small><b>{sc.age == null ? "None received" : fmtClock(captureTime(sc)) + " · " + age(sc.age)}</b></div>
          </div>
          {!ROOMS[sc.fl] && <p className="sub" style={{ margin: "0 0 10px" }}>{FLOOR_NAMES[sc.fl]} has no floor plan yet, so this camera is not shown on the map.</p>}
          {scInc.length > 0 && (
            <>
              <span className="lbl" style={{ marginTop: 0 }}>Active incidents</span>
              {scInc.map((i) => (
                <button key={i.id} className="rel" onClick={() => openIncident(i.id)}>
                  <span className="mono">{i.id}</span>
                  <b>{TYPES[i.type].label}</b>
                  <SeverityBadge v={i.severity} />
                  <StatusBadge v={i.status} />
                </button>
              ))}
            </>
          )}
          <div className="g2" style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => openCam(sc)}>▣ Inspect frame</button>
            <button className="btn gh" onClick={() => setSel(null)}>Clear selection</button>
          </div>
        </div>
      ) : (
        <div className="card note">
          <div className="ico" style={{ width: 34, height: 34 }}>☝</div>
          No camera selected. Tap any dot on the plan.
        </div>
      )}

      {unplanned.length > 0 && (
        <div className="card note">
          <div className="ico" style={{ width: 34, height: 34 }}>◫</div>
          <span>
            {unplanned.map((k) => FLOOR_NAMES[k]).join(", ")} ({CAMERAS.filter((c) => unplanned.includes(c.fl)).length} cameras) has no floor plan yet, so it is not drawn here.{" "}
            <button className="lnk" style={{ padding: 0 }} onClick={() => goCameras(unplanned[0])}>View these cameras →</button>
          </span>
        </div>
      )}

      <div className="sec"><b>Sections</b></div>
      {zones.map((z) => {
        const cs = CAMERAS.filter((c) => c.zone === z && c.fl === fl);
        return (
          <div
            key={z}
            className="card site"
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => setSel(cs[0].id)}
            onKeyDown={(e) => e.key === "Enter" && setSel(cs[0].id)}
          >
            <div className="ico">▣</div>
            <div style={{ flex: 1 }}>
              <b>{z}</b>
              <small>{cs.length} camera{cs.length > 1 ? "s" : ""}</small>
              <span className="on-t">{cs.filter((c) => c.age != null).length}/{cs.length} online</span>
            </div>
            <span>›</span>
          </div>
        );
      })}
    </div>
  );
}
