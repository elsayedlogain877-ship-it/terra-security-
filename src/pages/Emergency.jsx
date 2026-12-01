import { useState } from "react";
import PageHead, { RefreshBtn } from "../components/PageHead.jsx";
import FilterBar from "../components/FilterBar.jsx";
import IncidentCard from "../components/IncidentCard.jsx";
import { EmptyState, Skeleton } from "../components/Empty.jsx";
import { DemoTag } from "../components/Badges.jsx";
import { EMPTY_FILTERS, filterIncidents, byPriority, isActive } from "../incidents.js";
import { useRefresh } from "../utils.js";

const TABS = [
  ["active", "Active Emergencies", "var(--amb)"],
  ["critical", "Critical Incidents", "var(--red)"],
  ["high", "High Priority", "var(--amb)"],
  ["resolved", "Resolved Incidents", "var(--ok)"],
];
const inTab = {
  active: isActive,
  critical: (i) => isActive(i) && i.severity === "critical",
  high: (i) => isActive(i) && i.severity === "high",
  resolved: (i) => !isActive(i),
  all: () => true,
};

export default function Emergency({ incidents, onAct, openIncident, toast, initial = {} }) {
  const [tab, setTab] = useState(initial.tab || "active");
  const [f, setF] = useState({ ...EMPTY_FILTERS, ...(initial.filters || {}) });
  const [busy, refresh, at] = useRefresh();
  const set = (p) => setF((x) => ({ ...x, ...p }));

  const count = (k) => incidents.filter(inTab[k]).length;
  const list = filterIncidents(incidents.filter(inTab[tab]), f).sort(byPriority);
  const filtered = Object.keys(EMPTY_FILTERS).some((k) => f[k] !== EMPTY_FILTERS[k]);

  return (
    <div className="pg emg">
      <PageHead k="Incident response" title="Emergency Center" sub="Triage, assign and resolve incidents detected by the cameras.">
        <DemoTag />
        <RefreshBtn busy={busy} onClick={() => refresh(() => toast("Incident list refreshed"))} />
      </PageHead>

      <div className="stats" role="tablist" aria-label="Incident groups">
        {TABS.map(([k, l, c]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={"card stat" + (tab === k ? " sel" : "")} onClick={() => setTab(k)}>
            <span className="k mono" style={{ color: "var(--mut)", marginBottom: 0 }}>{l}</span>
            <div className="v" style={{ color: k === "resolved" ? "var(--ok)" : count(k) ? c : "var(--tx)" }}>{count(k)}</div>
            <small>{k === "resolved" ? "Closed" : "Need attention"}</small>
          </button>
        ))}
      </div>

      <div className="card note">
        ◷ <span>
          These incidents are <b>sample data</b> seeded in the app. Your actions work, but nothing is saved after a reload and no cameras are connected yet.
          <br /><span className="mono" style={{ fontSize: 10 }}>List refreshed {new Date(at).toLocaleTimeString("en-GB", { hour12: false })}</span>
        </span>
      </div>

      <FilterBar f={f} set={set} placeholder="Search by ID, camera, location or description" />

      <div className="sec">
        <b>{TABS.find((t) => t[0] === tab)[1]}</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>{list.length} shown</span>
      </div>

      {busy ? (
        <div className="ilist">{[0, 1, 2].map((n) => <Skeleton key={n} h={190} />)}</div>
      ) : list.length ? (
        <div className="ilist">
          {list.map((i) => <IncidentCard key={i.id} inc={i} onAct={onAct} onView={openIncident} />)}
        </div>
      ) : (
        <EmptyState
          icon="✓"
          title={filtered ? "No incidents match your filters" : "Nothing here"}
          text={filtered ? "Try removing a filter or searching for something else." : "There are no incidents in this group right now."}
          action={filtered ? "Clear filters" : tab !== "all" ? "Show all incidents" : undefined}
          onAction={() => { setF(EMPTY_FILTERS); if (!filtered) setTab("all"); }}
        />
      )}
    </div>
  );
}
