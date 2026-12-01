import { useState } from "react";
import Frame from "../components/Frame.jsx";
import PageHead, { RefreshBtn } from "../components/PageHead.jsx";
import { EmptyState, Skeleton } from "../components/Empty.jsx";
import { CAMERAS, camState, stat, STATUS_COLOR, FLOOR_NAMES, FLOOR_CODE, STATE_LABEL, captureTime, age } from "../data.js";
import { fmtClock } from "../incidents.js";
import { useRefresh } from "../utils.js";

const FLOORS = ["All", ...Object.keys(FLOOR_CODE)];
const STATUSES = [["all", "All"], ["fresh", "Fresh"], ["stale", "Stale"], ["off", "Offline"], ["flag", "Flagged"]];

export default function Cameras({ openCam, flagged, toast, initial = {} }) {
  const [f, setF] = useState(initial.floor || "All");
  const [s, setS] = useState(initial.status || "all");
  const [q, setQ] = useState("");
  const [busy, refresh, at] = useRefresh();

  const inFloor = (c) => f === "All" || c.fl === FLOOR_CODE[f];
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = (c) => [c.id, c.name, c.zone, FLOOR_NAMES[c.fl], STATE_LABEL[camState(c, flagged)], stat(c) === "off" ? "no signal" : "online"].join(" ").toLowerCase();
  const list = CAMERAS.filter((c) => inFloor(c) && (s === "all" || camState(c, flagged) === s) && words.every((w) => hay(c).includes(w)));

  const floorCounts = Object.fromEntries(FLOORS.map((k) => [k, k === "All" ? CAMERAS.length : CAMERAS.filter((c) => c.fl === FLOOR_CODE[k]).length]));
  const statusCount = (k) => CAMERAS.filter((c) => inFloor(c) && (k === "all" || camState(c, flagged) === k)).length;
  const dirty = f !== "All" || s !== "all" || q;
  const reset = () => { setF("All"); setS("all"); setQ(""); };

  return (
    <div className="pg cams">
      <PageHead k="Camera inspect" title="Cameras" sub="Newest still from every camera. Nothing here is live.">
        <RefreshBtn busy={busy} onClick={() => refresh(() => toast("Statuses refreshed · no newer frames (demo snapshots)"))} />
      </PageHead>

      <input
        className="search"
        type="search"
        aria-label="Search cameras"
        placeholder="⌕  Search by name, ID, zone, floor or status"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div>
        <span className="lbl" style={{ margin: "0 0 8px" }}>Floor</span>
        <div className="chips" role="group" aria-label="Filter by floor">
          {FLOORS.map((k) => (
            <button key={k} className={"chip" + (f === k ? " on" : "")} aria-pressed={f === k} onClick={() => setF(k)}>
              {k}<em>{floorCounts[k]}</em>
            </button>
          ))}
        </div>
        <span className="lbl" style={{ margin: "14px 0 8px" }}>Status</span>
        <div className="chips" role="group" aria-label="Filter by status">
          {STATUSES.map(([k, l]) => (
            <button key={k} className={"chip" + (s === k ? " on" : "")} aria-pressed={s === k} onClick={() => setS(k)}>
              {l}<em>{statusCount(k)}</em>
            </button>
          ))}
        </div>
      </div>

      <div className="card note">
        ◷ <span>
          Every camera shows a <b>static snapshot</b>. No live video streams are connected. Frames older than 2 minutes are marked stale so they are never mistaken for live footage.
          <br /><span className="mono" style={{ fontSize: 10 }}>Statuses refreshed {fmtClock(at)} · showing {list.length} of {CAMERAS.length}</span>
        </span>
      </div>

      {busy && CAMERAS.slice(0, 3).map((c) => <Skeleton key={c.id} h={200} />)}
      {!busy && list.map((c) => {
        const st = camState(c, flagged);
        const t = captureTime(c);
        return (
          <div className="card cam" key={c.id} role="button" tabIndex={0} onClick={() => openCam(c)} onKeyDown={(e) => e.key === "Enter" && openCam(c)}>
            <Frame c={c} cap />
            <div className="meta">
              <b>
                <span style={{ color: STATUS_COLOR[stat(c)] }}>
                  {st === "off" ? "● Offline" : stat(c) === "stale" ? "● Stale" : "● Online"}
                </span>
                <span className="mono" style={{ fontSize: 10, color: "var(--mut)" }}>{c.id} · 1080P</span>
                {flagged.includes(c.id) && <span className="pill" style={{ marginLeft: "auto" }}>Flagged</span>}
              </b>
              <small>{c.zone} · {FLOOR_NAMES[c.fl]}</small>
              <small className="mono">{t ? `Last frame ${fmtClock(t)} · ${age(c.age)}` : "No frame received · camera offline"}</small>
            </div>
          </div>
        );
      })}
      {!busy && !list.length && (
        <EmptyState
          icon="▣"
          title="No cameras match"
          text="Try a different search or clear the floor and status filters."
          action={dirty ? "Clear filters" : undefined}
          onAction={reset}
        />
      )}
    </div>
  );
}
