import { useState } from "react";
import AlertRow from "../components/AlertRow.jsx";
import PageHead, { RefreshBtn } from "../components/PageHead.jsx";
import { BarList, Columns } from "../components/Charts.jsx";
import { DemoTag } from "../components/Badges.jsx";
import { Skeleton } from "../components/Empty.jsx";
import { computeStats, byType, perDay, perWeek, fmtDur, fmtClock } from "../incidents.js";
import { first, useRefresh } from "../utils.js";
import { age } from "../data.js";

const MODES = ["armed", "home", "disarmed"];
const TYPE_COLOR = { fire: "var(--red)", accident: "var(--amb)", intrusion: "#e0795a", violence: "#c85a8a", suspicious: "#6aa8ff", other: "var(--mut)" };

export default function Dashboard({ go, mode, setMode, open, incidents, flagged, acts, setSheet, toast, openIncident, user, onTestSound }) {
  const mi = MODES.indexOf(mode);
  const [range, setRange] = useState("day");
  const [busy, refresh, at] = useRefresh();
  const S = computeStats(incidents, flagged);
  const hr = new Date().getHours();
  const hello = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const doRefresh = () => refresh(() => toast("Dashboard refreshed · demo data, no live connection"));

  const quick = [
    ["⚠", "Emergency Center", "Triage and resolve incidents", () => go("emg")],
    ["☰", "Incident history", "Search and export reports", () => go("hist")],
    ["▣", "Camera inspect", "Newest still from each camera", () => go("cam")],
    ["❖", "Site map", "Rooms and camera dots", () => go("map")],
    ["☎", "Call for assist", "Reach emergency services", () => setSheet("emergency")],
    ["✉", "Send update", "Notify the on-site team", () => toast("Update sent to the team")],
  ];
  // [label, value, footnote, color, action]
  const stats = [
    ["Total cameras", S.total, "On this site", null, () => go("cam")],
    ["Connected", S.connected, `${S.health}% of cameras`, "var(--ok)", () => go("cam")],
    ["Offline", S.offline, S.offline ? "Not reporting" : "All reporting", S.offline ? "var(--amb)" : null, () => go("cam", { preset: { status: "off" } })],
    ["Active emergencies", S.active, "Not yet resolved", S.active ? "var(--amb)" : null, () => go("emg")],
    ["Critical alerts", S.critical, "Active and critical", S.critical ? "var(--red)" : null, () => go("emg", { preset: { tab: "critical" } })],
    ["Resolved incidents", S.resolved, "Closed", "var(--ok)", () => go("emg", { preset: { tab: "resolved" } })],
    ["Security team", S.team, "Members (demo roster)", null, () => setSheet("team")],
    ["Avg response time", fmtDur(S.avgResp), "To first action", null, () => go("hist")],
  ];
  const seg = [
    ["Fresh", S.fresh, "var(--ok)", "fresh"],
    ["Stale", S.stale, "var(--amb)", "stale"],
    ["Offline", S.offline, "#7b857e", "off"],
    ["Flagged", S.flag, "#6aa8ff", "flag"],
  ];
  const recent = [...incidents].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);

  return (
    <div className="pg dash">
      <PageHead k="Site overview · RVT-02" title={hello} sub="Every camera on site, and what it last saw.">
        <DemoTag />
        {onTestSound && (
          <button className="chip" onClick={onTestSound}>
            🔊 Test alarm
          </button>
        )}
        <RefreshBtn busy={busy} onClick={doRefresh} />
      </PageHead>

      <button className="card site" onClick={() => go("cam")}>
        <div className="ico">▥</div>
        <div style={{ flex: 1 }}>
          <b>Riverside Tower</b>
          <small className="mono">48 Riverside Walk, Docklands</small>
          <span className="on-t">{S.connected} of {S.total} cameras connected</span>
        </div>
        <span>›</span>
      </button>

      <button className="search" onClick={() => go("cam")}>
        ⌕ &nbsp;Search cameras, zones or alerts <span style={{ marginLeft: "auto" }}>›</span>
      </button>

      <div className={"card sys " + (mode === "home" ? "home" : mode === "disarmed" ? "off" : "")}>
        <div className="row">
          <div className="ico" style={{ background: "rgba(200,245,90,.12)" }}>⛨</div>
          <div style={{ flex: 1 }}>
            <span className="k mono" style={{ color: "var(--mut)", marginBottom: 2 }}>System</span>
            <b style={{ fontSize: 19, fontWeight: 500 }}>
              {mode === "armed" ? "System armed" : mode === "home" ? "Home mode" : "System disarmed"}
            </b>
            <p className="sub" style={{ fontSize: 11 }}>
              {mode === "armed"
                ? "Every camera watched. Detections escalate."
                : mode === "home"
                ? "Perimeter watched. Interior quiet."
                : "Cameras record, no alerts escalate."}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <small className="mono" style={{ fontSize: 9, color: "var(--mut)" }}>SINCE 08:13</small>
            <br />
            <span className="pill" style={{ color: "var(--red)", background: "rgba(242,103,93,.12)", marginTop: 8, display: "inline-block" }}>
              {open} open
            </span>
          </div>
        </div>
        <div className="seg">
          <i style={{ transform: `translateX(${mi * 100}%)` }} />
          {MODES.map((m) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="stats">
        {stats.map(([l, v, n, c, act]) =>
          busy ? (
            <Skeleton key={l} h={104} />
          ) : (
            <button key={l} className="card stat" onClick={act}>
              <span className="k mono" style={{ color: "var(--mut)", marginBottom: 0 }}>{l}</span>
              <div className="v" style={c ? { color: c } : null}>{v}</div>
              <small>{n}</small>
            </button>
          )
        )}
      </div>

      <div className="card g3">
        <div><span className="k mono" style={{ color: "var(--mut)" }}>Site health</span><b>{S.health}%</b></div>
        <div><span className="k mono" style={{ color: "var(--mut)" }}>Avg frame age</span><b>{S.avgAge == null ? "—" : age(S.avgAge)}</b></div>
        <div><span className="k mono" style={{ color: "var(--mut)" }}>Stale frames</span><b style={{ color: "var(--amb)" }}>{S.stale}</b></div>
      </div>

      <div className="sec"><b>Camera status overview</b><span className="mono" onClick={() => go("cam")}>View all ›</span></div>
      <div className="card">
        <div className="stack" role="img" aria-label={seg.map(([l, n]) => `${l} ${n}`).join(", ")}>
          {seg.map(([l, n, c]) => n > 0 && <i key={l} style={{ flex: n, background: c }} title={`${l}: ${n}`} />)}
        </div>
        <div className="sgrid">
          {seg.map(([l, n, c, k]) => (
            <button key={l} className="sbtn" onClick={() => go("cam", { preset: { status: k } })}>
              <span className="dotk" style={{ background: c }} />
              <b>{n}</b>
              <small>{l}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="sec"><b>Incidents by type</b><DemoTag /></div>
      <div className="card">
        <BarList items={byType(incidents).map((t) => ({ ...t, color: TYPE_COLOR[t.key] }))} />
      </div>

      <div className="sec">
        <b>Incidents over time</b>
        <div className="chips" role="group" aria-label="Chart range">
          {[["day", "Daily"], ["week", "Weekly"]].map(([k, l]) => (
            <button key={k} className={"chip sm" + (range === k ? " on" : "")} aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="card">
        <Columns items={range === "day" ? perDay(incidents, 7) : perWeek(incidents, 4)} />
        <small className="sub" style={{ display: "block", marginTop: 10 }}>
          {range === "day" ? "Last 7 days, by calendar day." : "Last 4 weeks, in rolling 7-day windows."} Demo data.
        </small>
      </div>

      <div className="sec"><b>Quick actions</b><span className="mono" onClick={doRefresh}>Refresh →</span></div>
      <div className="qa">
        {quick.map(([i, t, d, f]) => (
          <button key={t} className="card" onClick={f}>
            <div className="ico">{i}</div>
            <b>{t}</b>
            <span>{d}</span>
          </button>
        ))}
      </div>

      <div className="sec"><b>Recent incidents</b><span className="mono" onClick={() => go("emg")}>View all ›</span></div>
      <div className="card" style={{ padding: "4px 16px" }}>
        {recent.map((a) => <AlertRow key={a.id} a={a} compact onOpen={openIncident} />)}
      </div>

      <div className="sec"><b>Recent activity</b><span className="mono" onClick={() => setSheet("activity")}>View all ›</span></div>
      <div className="card" style={{ padding: "4px 16px" }}>
        {acts.slice(0, 4).map((a, i) => (
          <div className="li" key={i}>
            <div className="ico" style={{ width: 34, height: 34, fontSize: 14 }}>⛨</div>
            <div><b>{a[0]}</b><span>{a[1]}</span></div>
            <em>{a[2]}</em>
          </div>
        ))}
        <p className="sub" style={{ fontSize: 10, margin: "6px 0 10px" }}>Refreshed {fmtClock(at)}</p>
      </div>
    </div>
  );
}
