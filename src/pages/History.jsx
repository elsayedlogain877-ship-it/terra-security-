import { useState } from "react";
import PageHead, { RefreshBtn } from "../components/PageHead.jsx";
import FilterBar from "../components/FilterBar.jsx";
import { EmptyState, Skeleton } from "../components/Empty.jsx";
import { DemoTag, SeverityBadge, StatusBadge, TypeIcon } from "../components/Badges.jsx";
import { EMPTY_FILTERS, filterIncidents, byNewest, TYPES, camOf, locationOf, memberOf, fmtDateTime } from "../incidents.js";
import { useRefresh } from "../utils.js";

const PAGE = 20;

export default function History({ incidents, openIncident, onExport, toast, initial = {} }) {
  const [f, setF] = useState({ ...EMPTY_FILTERS, ...(initial.filters || {}) });
  const [shown, setShown] = useState(PAGE);
  const [busy, refresh] = useRefresh();
  const set = (p) => { setF((x) => ({ ...x, ...p })); setShown(PAGE); };

  const list = filterIncidents(incidents, f).sort(byNewest);
  const filtered = Object.keys(EMPTY_FILTERS).some((k) => f[k] !== EMPTY_FILTERS[k]);

  return (
    <div className="pg hist">
      <PageHead k="Reports" title="Incident History" sub="Every incident on record. Search, filter and export.">
        <DemoTag />
        <RefreshBtn busy={busy} onClick={() => refresh(() => toast("History refreshed"))} />
        <button
          className="chip on"
          onClick={() => (list.length ? onExport(list, filtered) : toast("Nothing to export with the current filters", "err"))}
        >
          ⤓ Export CSV
        </button>
      </PageHead>

      <FilterBar f={f} set={set} placeholder="Search by Incident ID (e.g. INC-1012), camera or location" />

      <div className="sec">
        <b>Incidents</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>{list.length} of {incidents.length}</span>
      </div>

      {busy ? (
        <Skeleton h={320} />
      ) : list.length ? (
        <>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Incident</th><th>Type</th><th>Severity</th><th>Camera</th><th>Location</th><th>Date and time</th><th>Status</th><th>Assigned</th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, shown).map((i) => {
                  const m = memberOf(i.assignee);
                  return (
                    <tr key={i.id} tabIndex={0} onClick={() => openIncident(i.id)} onKeyDown={(e) => e.key === "Enter" && openIncident(i.id)} aria-label={"Open " + i.id}>
                      <td data-l="Incident"><b className="mono" style={{ fontWeight: 500 }}>{i.id}</b></td>
                      <td data-l="Type"><span className="tcell"><TypeIcon type={i.type} size={26} />{TYPES[i.type].label}</span></td>
                      <td data-l="Severity"><SeverityBadge v={i.severity} /></td>
                      <td data-l="Camera">{camOf(i) ? camOf(i).name : "Unknown"} <span className="mono" style={{ color: "var(--mut)", fontSize: 10 }}>{i.cam}</span></td>
                      <td data-l="Location">{locationOf(i)}</td>
                      <td data-l="Date and time">{fmtDateTime(i.createdAt)}</td>
                      <td data-l="Status"><StatusBadge v={i.status} /></td>
                      <td data-l="Assigned">{m ? m.name : <span style={{ color: "var(--mut)" }}>Unassigned</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {list.length > shown && (
            <button className="btn gh" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>
          )}
        </>
      ) : (
        <EmptyState
          icon="☰"
          title={filtered ? "No incidents match your filters" : "No incidents on record"}
          text={filtered ? "Check the Incident ID or widen the date range." : "Incidents will appear here once cameras report them."}
          action={filtered ? "Clear filters" : undefined}
          onAction={() => setF(EMPTY_FILTERS)}
        />
      )}
    </div>
  );
}
