import { useEffect, useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "../components/Empty.jsx";
import { SeverityBadge, StatusBadge, TypeIcon, DemoTag } from "../components/Badges.jsx";
import { initials, phoneHref } from "../team.js";
import { TYPES, isActive, byPriority, camOf, memberOf, rel, fmtDateTime, fmtClock } from "../incidents.js";
import { EMERGENCY_CONTACTS, emergencyBy } from "../data.js";
import { NOTIF_CATS, unreadCount } from "../notifications.js";
import { ResolveSheet } from "../components/incidentSheets.jsx";
import Qr from "../components/Qr.jsx";
import { approvedFor, qrPayload } from "../access.js";

// Navigation for the responder portal. Rendered by App in the same `.nav`
// element the admin tabs use, so the sidebar/bottom bar behaves identically.
export const PORTAL_TABS = [
  ["overview", "▦", "My shift"],
  ["alerts", "⚠", "Alerts"],
  ["mine", "◎", "Assigned"],
  ["contacts", "☎", "Contacts"],
  ["inbox", "✉", "Notifications"],
];

const SERVICE_BY_TYPE = {
  fire: "fire",
  accident: "ambulance",
  violence: "police",
  intrusion: "police",
  suspicious: "police",
  other: "police",
};

const serviceFor = (inc) => emergencyBy(SERVICE_BY_TYPE[inc.type] || "police");

const hours = () => new Date().getHours();
const greeting = () => (hours() < 12 ? "Good morning" : hours() < 18 ? "Good afternoon" : "Good evening");

const initialsOf = (name) => initials(name);

/** Alerts and assignments that concern one responder. */
export const portalNotifications = (notifs, incidents, user) =>
  notifs.filter((n) => {
    const inc = incidents.find((i) => i.id === n.incidentId);
    if (!inc) return false;
    return (
      (user && user.memberId && inc.assignee === user.memberId) ||
      n.cat === "critical" ||
      n.cat === "escalation" ||
      inc.severity === "critical" ||
      inc.severity === "high"
    );
  });

export const portalUnread = (notifs, incidents, user) =>
  unreadCount(portalNotifications(notifs, incidents, user));

/** Incidents a security member is responsible for. */
const mine = (incidents, user) => incidents.filter((i) => user.memberId && i.assignee === user.memberId);

/** Alerts a responder should see: everything still open, highest priority first. */
const openAlerts = (incidents) => incidents.filter(isActive).sort(byPriority);

function RespondCard({ inc, user, onAct, onResolve, onCall }) {
  const c = camOf(inc);
  const m = memberOf(inc.assignee);
  const assignsMe = user.memberId && inc.assignee === user.memberId;
  return (
    <article className={"card rsp " + inc.severity}>
      <div className="rsp-h">
        <TypeIcon type={inc.type} size={44} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="rsp-id">
            <b className="mono">{inc.id}</b>
            <SeverityBadge v={inc.severity} />
            <StatusBadge v={inc.status} />
          </div>
          <b className="rsp-t">{TYPES[inc.type].label}</b>
          <span className="sub" style={{ display: "block", fontSize: 12 }}>{inc.desc}</span>
        </div>
      </div>
      <div className="rsp-meta mono">
        {inc.cam} · {c ? c.name : "Unknown camera"} · {c ? c.zone : "Unknown location"}
        <br />
        {fmtDateTime(inc.createdAt)} · {rel(inc.createdAt)}
      </div>
      <div className="rsp-foot">
        <span className="bdg">
          {m ? "Assigned · " + m.name : "Unassigned"}
        </span>
        {assignsMe && <span className="bdg ss-in_progress">Yours</span>}
      </div>
      <div className="mact">
        {inc.status === "new" && (
          <button className="chip on" onClick={() => onAct("acknowledge", inc)}>✓ Acknowledge</button>
        )}
        {inc.status === "acknowledged" && (
          <button className="chip on" onClick={() => onAct("progress", inc)}>▶ Start response</button>
        )}
        {inc.status === "in_progress" && (
          <button className="chip on" onClick={() => onResolve(inc)}>✓ Resolve</button>
        )}
        <a className="chip" href={phoneHref(serviceFor(inc).number)} onClick={() => onCall(inc)}>
          ☎ {serviceFor(inc).name.split(" ")[0]} {serviceFor(inc).number}
        </a>
      </div>
    </article>
  );
}

export default function SecurityPortal({
  user,
  view,
  incidents,
  notifs,
  team,
  onNav,
  onAct,
  onResolve,
  onNotifRead,
  onNotifClear,
  onReadAll,
  onTestSound,
  toast,
}) {
  const [ready, setReady] = useState(false);
  const [resolving, setResolving] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 420);
    return () => clearTimeout(t);
  }, []);

  if (!user) return null;
  if (!Array.isArray(incidents)) {
    return (
      <div className="pg portal">
        <ErrorState
          title="Could not load incidents"
          text="The local incident store could not be read."
          action="Reload the app"
          onAction={() => window.location.reload()}
        />
      </div>
    );
  }
  const myList = mine(incidents, user).filter(isActive).sort(byPriority);
  const alerts = openAlerts(incidents);
  const critical = alerts.filter((i) => i.severity === "critical");
  const awaitingMe = myList.filter((i) => i.status === "new").length;
  const onDuty = team.filter((m) => m.active);

  const relevant = portalNotifications(notifs, incidents, user).sort((a, b) => b.at - a.at);
  const unread = unreadCount(relevant);
  // The confirmed pass this member was let in with.
  const pass = approvedFor(user.email);

  const call = (inc) => {
    const s = serviceFor(inc);
    toast("Dialling " + s.number + " · " + s.name);
  };

  if (!ready) {
    return (
      <div className="pg portal">
        <div className="portal-hero" style={{ opacity: 0.6 }}>
          <span className="k">Security portal</span>
          <h1>Loading your shift…</h1>
        </div>
        <Skeleton h={92} />
        <Skeleton h={140} />
        <Skeleton h={140} />
      </div>
    );
  }

  /* ---------------- overview ---------------- */
  const Overview = () => (
    <div className="pg portal">
      <div className="portal-hero">
        <span className="k">Security portal</span>
        <h1>{greeting()}, {user.name.split(" ")[0]}</h1>
        <p className="sub">
          {user.role} · {user.memberId ? "On duty" : "Read-only support"} · {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "short" })}
        </p>
        <div className="pha" style={{ marginTop: 12 }}>
          <DemoTag />
          <button className="chip" onClick={onTestSound}>🔊 Test alarm</button>
        </div>
      </div>

      {pass && (
        <div className="card pass-card">
          <div style={{ minWidth: 0, flex: 1 }}>
            <span className="k">Access pass</span>
            <b className="mono" style={{ fontSize: 17 }}>{pass.code}</b>
            <p className="sub" style={{ margin: "4px 0 0", fontSize: 11 }}>
              Confirmed by {pass.decidedBy || "control room"}
              {pass.decidedAt ? " · " + fmtDateTime(pass.decidedAt) : ""}
            </p>
          </div>
          <Qr value={qrPayload(pass)} size={78} label="Your access QR pass" />
        </div>
      )}

      {critical.length > 0 && (
        <div className="pstrip" role="status">
          <span className="pstrip-dot" aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <b>{critical.length} critical alert{critical.length === 1 ? "" : "s"} need a response</b>
            <span className="sub" style={{ display: "block", fontSize: 12 }}>
              {critical[0].id} · {TYPES[critical[0].type].label} · {camOf(critical[0]) ? camOf(critical[0]).zone : "Unknown location"} · {rel(critical[0].createdAt)}
            </span>
          </div>
          <button className="chip" onClick={() => onNav && onNav("alerts")}>View</button>
        </div>
      )}

      <div className="pstats">
        <div className="card pstat">
          <span className="k">Assigned to me</span>
          <b>{myList.length}</b>
          <small>{awaitingMe ? awaitingMe + " still new" : "Nothing waiting"}</small>
        </div>
        <div className="card pstat">
          <span className="k">Open alerts</span>
          <b style={{ color: alerts.length ? "var(--amb)" : undefined }}>{alerts.length}</b>
          <small>Site-wide</small>
        </div>
        <div className="card pstat">
          <span className="k">Unread</span>
          <b>{unread}</b>
          <small>Notifications</small>
        </div>
      </div>

      <div className="sec">
        <b>Your queued work</b>
        <span className="mono" style={{ color: "var(--mut)", cursor: "default" }}>{myList.length} open</span>
      </div>
      {myList.length ? (
        myList.slice(0, 3).map((i) => (
          <RespondCard key={i.id} inc={i} user={user} onAct={onAct} onResolve={setResolving} onCall={call} />
        ))
      ) : (
        <EmptyState
          icon="◎"
          title="Nothing assigned to you"
          text="New assignments from the control room appear here."
        />
      )}

      <div className="sec"><b>Emergency lines</b></div>
      <div className="pgrid">
        {EMERGENCY_CONTACTS.slice(0, 4).map((c) => (
          <a
            key={c.id}
            className="card pcall"
            href={c.number ? phoneHref(c.number) : undefined}
            onClick={c.number ? () => toast("Dialling " + c.number + " · " + c.name) : undefined}
            style={c.number ? undefined : { cursor: "default" }}
          >
            <span className="ico" style={{ color: c.tone, width: 36, height: 36, fontSize: 15 }}>{c.icon}</span>
            <div style={{ minWidth: 0 }}>
              <b>{c.name}</b>
              {c.number ? <span className="mono">{c.number}</span> : null}
            </div>
          </a>
        ))}
      </div>
    </div>
  );

  /* ---------------- alerts ---------------- */
  const Alerts = () => (
    <div className="pg portal">
      <div className="portal-hero">
        <span className="k">Emergency alerts</span>
        <h1>Open alerts</h1>
        <p className="sub">Every incident still open on site, highest severity first. Acknowledge, respond, or call the right line.</p>
      </div>
      {alerts.length ? (
        alerts.map((i) => (
          <RespondCard key={i.id} inc={i} user={user} onAct={onAct} onResolve={setResolving} onCall={call} />
        ))
      ) : (
        <EmptyState icon="✓" title="No open alerts" text="Site is clear. New detections appear here instantly with the alarm panel." />
      )}
    </div>
  );

  /* ---------------- assigned to me ---------------- */
  const Mine = () => (
    <div className="pg portal">
      <div className="portal-hero">
        <span className="k">My caseload</span>
        <h1>Assigned incidents</h1>
        <p className="sub">Work the control room has given you. Resolving an incident closes it for everyone.</p>
      </div>
      {myList.length ? (
        myList.map((i) => (
          <RespondCard key={i.id} inc={i} user={user} onAct={onAct} onResolve={setResolving} onCall={call} />
        ))
      ) : (
        <EmptyState icon="◎" title="No incidents assigned to you" text="When an administrator assigns you an incident it shows up here with its location and severity." />
      )}
      {myList.length === 0 && alerts.length > 0 && (
        <div className="card note">
          ◷ <span>There {alerts.length === 1 ? "is" : "are"} {alerts.length} open alert{alerts.length === 1 ? "" : "s"} on site. Open <b>Alerts</b> to acknowledge one and take it.</span>
        </div>
      )}
    </div>
  );

  /* ---------------- contacts ---------------- */
  const Contacts = () => (
    <div className="pg portal">
      <div className="portal-hero">
        <span className="k">Emergency services</span>
        <h1>Call list</h1>
        <p className="sub">Official Egyptian emergency numbers and the team on duty. Tapping dials — Terra never calls on its own.</p>
      </div>
      <div className="ecards">
        {EMERGENCY_CONTACTS.map((c) => (
          <article className="card ec" key={c.id}>
            <div className="ec-top">
              <div className="ico" style={{ color: c.tone }}>{c.icon}</div>
              <span className="bdg">{c.id === "fire" ? "Civil protection" : c.id}</span>
            </div>
            <b>{c.name}</b>
            <p className="sub">{c.desc}</p>
            {c.number ? (
              <>
                <a className="ec-num mono" href={phoneHref(c.number)}>{c.number}</a>
                <a className="btn" href={phoneHref(c.number)} onClick={() => toast("Dialling " + c.number + " · " + c.name)}>
                  ☎ Call Now
                </a>
              </>
            ) : null}
          </article>
        ))}
      </div>

      <div className="sec">
        <b>Team on duty</b>
        <span className="mono" style={{ color: "var(--mut)", cursor: "default" }}>{onDuty.length} active</span>
      </div>
      <div className="card" style={{ padding: "4px 16px" }}>
        {onDuty.map((m) => (
          <div className="li" key={m.id}>
            <div className="ico">{initialsOf(m.name)}</div>
            <div style={{ minWidth: 0 }}>
              <b>{m.name}</b>
              <span>{m.role}{m.title ? " · " + m.title : ""}</span>
            </div>
            {m.id === user.memberId && <em>You</em>}
          </div>
        ))}
      </div>
    </div>
  );

  /* ---------------- notifications ---------------- */
  const Inbox = () => (
    <div className="pg portal">
      <div className="portal-hero">
        <span className="k">Inbox</span>
        <h1>Notifications</h1>
        <p className="sub">Alerts and assignments sent to you. Clearing them only removes them from this list.</p>
        <div className="pha" style={{ marginTop: 12 }}>
          {unread > 0 && <button className="chip on" onClick={onReadAll}>✓ Mark all as read</button>}
          {relevant.length > 0 && (
            <button className="chip" onClick={() => { onNotifClear(relevant.map((n) => n.id)); toast("Notifications cleared"); }}>
              🗑 Clear notifications
            </button>
          )}
        </div>
      </div>
      {relevant.length ? (
        relevant.map((n) => (
          <article className={"card nt" + (n.cat === "critical" ? " crit" : "") + (n.read ? " read" : "")} key={n.id}>
            <div className="nt-h">
              <span className={"bdg" + (n.cat === "critical" ? " sv critical" : n.cat === "escalation" ? " sv high" : "")}>
                {NOTIF_CATS[n.cat]}
              </span>
              <span className="mono" style={{ fontSize: 10, color: "var(--mut)" }}>{rel(n.at)} · {fmtClock(n.at)}</span>
            </div>
            <b className="nt-t">{n.title}</b>
            <p className="sub" style={{ marginTop: 4 }}>{n.body}</p>
            <div className="mact" style={{ marginTop: 10 }}>
              {!n.read && <button className="chip sm" onClick={() => onNotifRead(n.id)}>✓ Mark read</button>}
              <button className="chip sm" onClick={() => onNotifClear([n.id])}>🗑 Clear</button>
            </div>
          </article>
        ))
      ) : (
        <EmptyState icon="✉" title="No notifications" text="Critical alerts and assignments addressed to you land here." />
      )}
    </div>
  );

  return (
    <>
      {view === "overview" && <Overview />}
      {view === "alerts" && <Alerts />}
      {view === "mine" && <Mine />}
      {view === "contacts" && <Contacts />}
      {view === "inbox" && <Inbox />}
      {resolving && (
        <ResolveSheet
          inc={resolving}
          onClose={() => setResolving(null)}
          onConfirm={(note) => {
            onResolve(resolving, note);
            setResolving(null);
          }}
        />
      )}
    </>
  );
}
