import { useState } from "react";
import PageHead from "../components/PageHead.jsx";
import { EmptyState } from "../components/Empty.jsx";
import { DemoTag, SeverityBadge } from "../components/Badges.jsx";
import { NOTIF_CATS, ESCALATION_OPTIONS, unreadCount } from "../notifications.js";
import { rel, fmtClock } from "../incidents.js";
import { notifiable } from "../team.js";
import { previewAlarm } from "../alarm.js";

const FILTERS = [["all", "All"], ...Object.entries(NOTIF_CATS)];

export default function Notifications({ items, incidents, prefs, setPrefs, escalations, team, onRead, onReadAll, onDelete, onOpen, onClearAll, toast }) {
  const [cat, setCat] = useState("all");
  const [busy, setBusy] = useState(false);

  const list = items.filter((n) => cat === "all" || n.cat === cat);
  const unread = unreadCount(items);
  const recipients = notifiable(team);
  const openCritical = incidents.filter((i) => i.severity === "critical" && i.status !== "resolved").length;

  const markAll = () => {
    if (!unread) return toast("Nothing unread");
    onReadAll();
    toast(unread + " notification" + (unread === 1 ? "" : "s") + " marked as read");
  };

  return (
    <div className="pg notifs">
      <PageHead k="Inbox" title="Notifications" sub="Alerts raised by incidents, escalations and team assignments.">
        <DemoTag />
        {unread > 0 && <button className="chip on" onClick={markAll}>✓ Mark all as read</button>}
        {items.length > 0 && (
          <button className="chip" onClick={onClearAll}>🗑 Clear notifications</button>
        )}
      </PageHead>

      <div className="chips" role="group" aria-label="Filter notifications by type">
        {FILTERS.map(([k, l]) => (
          <button key={k} className={"chip" + (cat === k ? " on" : "")} aria-pressed={cat === k} onClick={() => setCat(k)}>
            {l}
            <em>{k === "all" ? items.length : items.filter((n) => n.cat === k).length}</em>
          </button>
        ))}
      </div>

      <div className="sec">
        <b>{cat === "all" ? "All notifications" : NOTIF_CATS[cat]}</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>
          {unread} unread
        </span>
      </div>

      {list.length ? (
        list.map((n) => (
          <article className={"card nt" + (n.cat === "critical" ? " crit" : "") + (n.read ? " read" : "")} key={n.id}>
            <div className="nt-h">
              <span className={"bdg" + (n.cat === "critical" ? " sv critical" : n.cat === "escalation" ? " sv high" : "")}>
                {NOTIF_CATS[n.cat]}
              </span>
              <span className="mono" style={{ fontSize: 10, color: "var(--mut)" }} title={new Date(n.at).toLocaleString()}>
                {rel(n.at)} · {fmtClock(n.at)}
              </span>
            </div>
            <b className="nt-t">{n.title}</b>
            <p className="sub" style={{ marginTop: 4 }}>{n.body}</p>
            {n.demo && <span className="bdg demo">Demo — nothing was sent</span>}
            <div className="mact" style={{ marginTop: 10 }}>
              <button className="chip sm" onClick={() => onOpen(n.incidentId)}>↗ View incident</button>
              {!n.read && <button className="chip sm" onClick={() => onRead(n.id)}>✓ Mark read</button>}
              <button className="chip sm" onClick={() => onDelete(n.id)}>🗑 Delete</button>
            </div>
          </article>
        ))
      ) : (
        <EmptyState icon="✉" title="No notifications here" text="New incident alerts and escalations appear in this inbox." action={cat !== "all" ? "Show all" : undefined} onAction={() => setCat("all")} />
      )}

      <div className="sec">
        <b>Alarm and notification preferences</b>
      </div>
      <div className="card">
        <PrefRow
          label="Alarm sound"
          hint="Repeating siren for critical incidents. Browsers need one tap before audio can play."
          on={prefs.sound}
          onChange={(v) => setPrefs({ ...prefs, sound: v })}
        />
        <PrefRow
          label="Alarm for new critical incidents"
          hint="Shows the red alarm panel when a critical incident arrives."
          on={prefs.alarmCritical}
          onChange={(v) => setPrefs({ ...prefs, alarmCritical: v })}
        />
        <PrefRow
          label="Notify team members who enabled notifications"
          hint={`${recipients.length} member${recipients.length === 1 ? "" : "s"} would receive this alert (demo — nothing is sent).`}
          on={prefs.teamNotify}
          onChange={(v) => setPrefs({ ...prefs, teamNotify: v })}
        />
        <label style={{ display: "block", marginTop: 14 }}>
          <span className="lbl" style={{ marginTop: 0 }}>Escalate critical alerts after</span>
          <select
            className="fld"
            value={prefs.escalateAfter}
            onChange={(e) => setPrefs({ ...prefs, escalateAfter: Number(e.target.value) })}
          >
            {ESCALATION_OPTIONS.map((s) => (
              <option key={s} value={s}>{s < 60 ? s + " seconds" : s / 60 + " minutes"}</option>
            ))}
          </select>
        </label>
        <p className="sub" style={{ fontSize: 11, marginTop: 10 }}>
          Escalation only raises an in-app alert and records the time. It does not message anyone else yet.
        </p>
        <button
          className="chip on"
          style={{ marginTop: 12 }}
          onClick={async () => {
            const ok = await previewAlarm();
            toast(ok ? "Playing the alarm siren…" : "This browser blocked the sound. Tap again, or check the tab volume.", ok ? undefined : "err");
          }}
        >
          🔊 Test alarm sound
        </button>
      </div>

      <div className="sec">
        <b>Escalation log</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>{escalations.length} recorded</span>
      </div>
      <div className="card" style={{ padding: escalations.length ? "4px 16px" : 16 }}>
        {escalations.length ? (
          escalations
            .slice()
            .reverse()
            .map((e, i) => (
              <div className="li" key={e.incidentId + "-" + i}>
                <div className="ico" style={{ color: "var(--amb)" }}>▲</div>
                <div>
                  <b>{e.incidentId} escalated</b>
                  <span>{e.team.length ? "Prepared for " + e.team.join(", ") : "No member with notifications enabled"} (demo)</span>
                </div>
                <em>{fmtClock(e.at)}</em>
              </div>
            ))
        ) : (
          <p className="sub" style={{ margin: 0 }}>
            No escalations yet. A critical alert that stays unacknowledged for {prefs.escalateAfter < 60 ? prefs.escalateAfter + "s" : prefs.escalateAfter / 60 + "m"} is escalated once.
          </p>
        )}
      </div>

      <div className="card note">
        <SeverityBadge v="critical" />
        <span style={{ flex: 1 }}>
          {openCritical} critical incident{openCritical === 1 ? "" : "s"} still open. SMS, WhatsApp and push notifications are not
          connected — this inbox is local to this browser.
        </span>
      </div>

      <button className="btn gh" disabled={busy} onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); toast("Inbox refreshed"); }, 500); }}>
        ⟳ Refresh inbox
      </button>
    </div>
  );
}

function PrefRow({ label, hint, on, onChange }) {
  return (
    <button
      className="pref"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      style={{ cursor: "pointer", width: "100%", background: "none", border: 0, color: "inherit", textAlign: "left" }}
    >
      <span className="pref-sw" data-on={on ? "1" : "0"} aria-hidden="true"><i /></span>
      <span style={{ minWidth: 0 }}>
        <b>{label}</b>
        <span>{hint}</span>
      </span>
    </button>
  );
}
