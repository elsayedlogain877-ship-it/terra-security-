import { useState, useEffect, useRef } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import Cameras from "./pages/Cameras.jsx";
import MapTab from "./pages/MapTab.jsx";
import Emergency from "./pages/Emergency.jsx";
import History from "./pages/History.jsx";
import IncidentDetails from "./pages/IncidentDetails.jsx";
import Contacts from "./pages/Contacts.jsx";
import Team from "./pages/Team.jsx";
import Notifications from "./pages/Notifications.jsx";
import Access from "./pages/Access.jsx";
import SecurityPortal, { PORTAL_TABS, portalUnread } from "./pages/SecurityPortal.jsx";
import NewIncidentSheet from "./components/NewIncidentSheet.jsx";
import AlarmNotification from "./components/AlarmNotification.jsx";
import AuthSheet from "./components/AuthSheet.jsx";
import LockScreen from "./components/LockScreen.jsx";
import Splash from "./components/Splash.jsx";
import { AccountSheet, AlertsSheet, EmergencySheet, CameraSheet, ReportSheet } from "./components/sheets.jsx";
import { AssignSheet, ResolveSheet, ExportSheet, ActivitySheet, TeamSheet } from "./components/incidentSheets.jsx";
import { Person, ThemeIcon } from "./components/Icons.jsx";
import { ACTIVITY0, FLOOR_CODE } from "./data.js";
import { loadIncidents, saveIncidents, applyAction, toCsv, isActive, byPriority, TYPES } from "./incidents.js";
import { TEAM, notifiable } from "./team.js";
import { seedNotifications, incidentNotification, assignmentNotification, escalationNotification, unreadCount } from "./notifications.js";
import { store, first } from "./utils.js";
import { useLanguage } from "./i18n.js";
import { primeAudio, previewAlarm } from "./alarm.js";
import { sessionUser, isMember } from "./accounts.js";
import { onAccess, pendingRequests } from "./access.js";

const TABS = [
  ["dash", "▦", "Dashboard"],
  ["cam", "▣", "Cameras"],
  ["map", "❖", "Map"],
  ["emg", "⚠", "Emergency"],
  ["hist", "☰", "History"],
  ["cont", "☎", "Contacts"],
  ["team", "⛨", "Team"],
  ["access", "⧉", "Access"],
  ["notifs", "✉", "Inbox"],
];
const TITLES = {
  dash: "Dashboard",
  cam: "Cameras",
  map: "Site map",
  emg: "Emergency Center",
  hist: "Incident History",
  cont: "Emergency Contacts",
  team: "Security Team",
  access: "Access requests",
  notifs: "Notifications",
};
const PORTAL_TITLES = {
  overview: "My shift",
  alerts: "Alerts",
  mine: "Assigned incidents",
  contacts: "Contacts",
  inbox: "Notifications",
};
const CLEARED_KEY = "terra_notif_cleared_v1";
const CLEARED_AT = "terra_notif_cleared_at";

export default function App() {
  const [tab, setTab] = useState("dash");
  const { lang, toggle: toggleLang } = useLanguage();
  const [mode, setMode0] = useState("armed");
  // Administrators and security members both keep a session; the role decides
  // which experience is rendered.
  const [user, setUser] = useState(() => sessionUser());
  const [theme, setTheme] = useState(() => store.get("terra_theme", "dark"));
  const [incidents, setIncidents] = useState(() => loadIncidents()); // persisted in this browser
  const [notifs, setNotifs] = useState(() => {
    const cleared = new Set(store.get(CLEARED_KEY, []));
    const since = store.get(CLEARED_AT, 0);
    return seedNotifications(incidents).filter((n) => !cleared.has(n.key) && n.at > since);
  });
  const [ptab, setPtab] = useState("overview"); // security portal section
  const [, setAccessV] = useState(0); // bump when an access request is confirmed
  // Requests arrive from another tab (the gate) and from the portal sign-in sheet.
  useEffect(() => onAccess(() => setAccessV((v) => v + 1)), []);
  const [prefs, setPrefs] = useState(() => ({
    sound: true,
    alarmCritical: true,
    teamNotify: true,
    escalateAfter: 120,
    ...store.get("terra_alarm_prefs", {}),
  }));
  const [alarmId, setAlarmId] = useState(null);
  const [escalations, setEscalations] = useState([]);
  const [, setTeamV] = useState(0); // bump to re-render after roster changes
  // Incidents already open when the app starts must not alarm on load. Only a
  // critical incident that arrives while the app is open raises the alarm.
  const alerted = useRef(
    new Set(
      incidents.filter((i) => i.severity === "critical" && i.status === "new").map((i) => i.id)
    )
  );
  const escalated = useRef(new Set()); // incidents that already escalated
  const [sheet, setSheet] = useState(null);
  const [cam, setCam] = useState(null);
  const [flagged, setFlagged] = useState([]);
  const [rep, setRep] = useState({ cam: "CAM-04", why: "Frame is frozen" });
  const [msg, setMsg] = useState(null);
  const [acts, setActs] = useState(ACTIVITY0);
  const [splash, setSplash] = useState(true);
  const [incId, setIncId] = useState(null); // incident details page
  const [selInc, setSelInc] = useState(null); // incident targeted by assign / resolve sheets
  const [exp, setExp] = useState(null); // pending CSV export
  const [preset, setPreset] = useState({}); // initial filters for the page being opened
  const [focus, setFocus] = useState(null); // camera to preselect on the map
  const [navKey, setNavKey] = useState(0);
  const timer = useRef();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    store.set("terra_theme", theme);
  }, [theme]);
  const memberMode = isMember(user);
  useEffect(() => {
    document.title = (incId || (memberMode ? PORTAL_TITLES[ptab] : TITLES[tab])) + " · Terra Security";
  }, [tab, incId, ptab, memberMode]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => store.set("terra_alarm_prefs", prefs), [prefs]);
  useEffect(() => saveIncidents(incidents), [incidents]);

  const toast = (m, kind) => {
    clearTimeout(timer.current);
    setMsg({ m, kind, id: Date.now() });
    timer.current = setTimeout(() => setMsg(null), 2600);
  };
  const log = (title, detail) => setActs((a) => [[title, detail, "just now"], ...a]);
  const actor = user ? user.name : "Operator";

  /* ---- Part 2: notifications, alarm and escalation ---- */
  const pushNotif = (n) =>
    setNotifs((l) => {
      if (store.get(CLEARED_KEY, []).includes(n.key)) return l;
      return l.some((x) => x.key === n.key) ? l : [n, ...l].slice(0, 80);
    });

  // Clear all (or some) notifications. Cleared keys stay cleared after a reload.
  const clearNotifs = (ids) => {
    if (!ids) store.set(CLEARED_AT, Date.now());
    setNotifs((list) => {
      const gone = ids ? list.filter((n) => ids.includes(n.id)) : list;
      store.set(CLEARED_KEY, [...new Set([...store.get(CLEARED_KEY, []), ...gone.map((n) => n.key)])]);
      return ids ? list.filter((n) => !ids.includes(n.id)) : [];
    });
  };

  // New critical incident -> red alarm panel + notification + prepared team delivery.
  useEffect(() => {
    if (!prefs.alarmCritical) return;
    const next = incidents.find(
      (i) => i.severity === "critical" && i.status === "new" && !alerted.current.has(i.id)
    );
    if (!next) return;
    alerted.current.add(next.id);
    setAlarmId(next.id);
    pushNotif(incidentNotification(next));
    if (prefs.teamNotify) {
      const to = notifiable();
      log(
        "Critical alert prepared",
        next.id + " → " + (to.length ? to.map((m) => m.name).join(", ") : "no member enabled notifications") + " (demo)"
      );
    }
  }, [incidents, prefs.alarmCritical, prefs.teamNotify]);

  // Stop showing the alarm once its incident is acknowledged, resolved or removed.
  useEffect(() => {
    if (!alarmId) return;
    const inc = incidents.find((i) => i.id === alarmId);
    if (!inc || inc.status !== "new") setAlarmId(null);
  }, [incidents, alarmId]);

  // Escalation: a critical alert left unacknowledged past the configured window, once per incident.
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      incidents.forEach((i) => {
        if (i.severity !== "critical" || i.status !== "new" || escalated.current.has(i.id)) return;
        if (now - i.createdAt < prefs.escalateAfter * 1000) return;
        escalated.current.add(i.id);
        const to = prefs.teamNotify ? notifiable() : [];
        setEscalations((l) => [...l, { incidentId: i.id, at: now, team: to.map((m) => m.name) }]);
        pushNotif(
          escalationNotification(i, Math.max(1, Math.round((now - i.createdAt) / 60000)), to)
        );
        log("Incident escalated", i.id + " · unacknowledged, escalation recorded (demo)");
      });
    };
    tick();
    const t = setInterval(tick, 10000);
    return () => clearInterval(t);
  }, [incidents, prefs.escalateAfter, prefs.teamNotify]);

  const stopAlarm = () => setAlarmId(null);
  const ackFromAlarm = (inc) => {
    setAlarmId(null);
    onAct("acknowledge", inc);
  };

  const openN = incidents.filter((i) => i.status === "new").length;
  const open = mode === "armed" ? openN : Math.min(openN, 1);

  const setMode = (m) => {
    setMode0(m);
    log(
      "System " + (m === "home" ? "Home mode" : m === "armed" ? "Armed" : "Disarmed"),
      "Operator " + (user ? first(user) : "ZK") + " at " + new Date().toTimeString().slice(0, 5)
    );
    toast(m === "home" ? "System home." : m === "armed" ? "System armed." : "System disarmed.");
  };

  const openAuth = () => setSheet("auth");
  const goPortal = (k) => {
    setPtab(k);
    setSheet(null);
    setNavKey((n) => n + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const onAuth = (u, isNew) => {
    setUser(u);
    // The session keeps the confirmation the sign-in was granted with.
    store.set("terra_session", { email: u.email, pass: u.pass });
    setSheet(null);
    setIncId(null);
    setPtab("overview");
    setTab("dash");
    toast((isNew ? "Administrator created · welcome, " : "Welcome back, ") + first(u));
  };
  const saveUser = (u) => {
    setUser(u);
    store.set("terra_users", store.get("terra_users", []).map((x) => (x.email === u.email ? u : x)));
  };
  const logout = () => {
    setUser(null);
    store.set("terra_session", null);
    setSheet(null);
    toast("Logged out");
  };

  // Navigation. opts.preset seeds the filters of the target page; opts.focus selects a camera on the map.
  const go = (t, opts = {}) => {
    setTab(t);
    setIncId(null);
    setSheet(null);
    setPreset(opts.preset || {});
    setFocus(opts.focus || null);
    setNavKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goCameras = (floorCode) => go("cam", { preset: { floor: Object.keys(FLOOR_CODE).find((k) => FLOOR_CODE[k] === floorCode) } });
  const openIncident = (id) => {
    setSheet(null);
    setIncId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openCam = (c) => {
    setCam(c);
    setSheet("cam");
  };

  /* ---- incident actions ---- */
  const update = (id, action, extra = {}) =>
    setIncidents((list) => list.map((i) => (i.id === id ? applyAction(i, action, { actor, ...extra }) : i)));
  const label = (i) => i.id + " · " + TYPES[i.type].label;

  const onAct = (action, inc) => {
    if (action === "assign" || action === "resolve") {
      setSelInc(inc.id);
      setSheet(action);
      return;
    }
    update(inc.id, action);
    if (action === "acknowledge") {
      log("Incident acknowledged", label(inc));
      toast(inc.id + " acknowledged");
    } else if (action === "progress") {
      log("Incident in progress", label(inc));
      toast(inc.id + " marked in progress");
    }
  };
  const ackOne = (id) => {
    const inc = incidents.find((i) => i.id === id);
    if (inc) onAct("acknowledge", inc);
  };
  const ackAll = () => {
    setIncidents((list) => list.map((i) => (i.status === "new" ? applyAction(i, "acknowledge", { actor }) : i)));
    log("All alerts acknowledged", openN + " incident" + (openN === 1 ? "" : "s"));
    setSheet(null);
    toast("All alerts acknowledged");
  };
  const target = selInc && incidents.find((i) => i.id === selInc);
  const doAssign = (member) => {
    if (target.assignee === member.id) return toast(member.name + " is already assigned", "err");
    update(target.id, "assign", { member });
    pushNotif(assignmentNotification(target, member));
    log("Incident assigned", target.id + " → " + member.name);
    toast(target.id + " assigned to " + member.name);
    setSheet(null);
  };
  // Demo trigger: a detection that arrives while the app is open. This is what raises
  // the alarm panel and the siren — opening the app on an already-open incident does not.
  const simulateAlert = async () => {
    // Unlock audio inside the click, so the siren plays the moment the alarm appears.
    await primeAudio();
    const now = Date.now();
    const no = incidents.reduce((n, i) => Math.max(n, Number(String(i.id).split("-")[1]) || 0), 0) + 1;
    const id = "INC-" + no;
    const inc = {
      id,
      type: "fire",
      severity: "critical",
      cam: "CAM-06",
      desc: "Simulated detection: heat and smoke signature in the service yard.",
      tag: "FIRE",
      createdAt: now,
      status: "new",
      assignee: null,
      resolvedAt: null,
      image: null,
      demo: true,
      timeline: [
        { id: id + "-0", at: now, actor: "System", kind: "detected", text: "Detected by CAM-06 · Service yard", note: "" },
      ],
    };
    setIncidents((list) => [inc, ...list]);
    log("Critical detection received", id + " · CAM-06 Service yard (demo)");
    toast("New critical alert received");
  };

  const doResolve = (note) => {
    update(target.id, "resolve", { note });
    log("Incident resolved", label(target));
    toast(target.id + " resolved");
    setSheet(null);
  };

  /* ---- security portal actions ---- */
  const memberAct = (action, inc) => onAct(action, inc);
  const memberResolve = (inc, note) => {
    update(inc.id, "resolve", { note });
    log("Incident resolved", label(inc) + " · " + (inc.assignee === user?.memberId ? "own caseload" : "portal"));
    toast(inc.id + " resolved");
  };

  // Admin-raised incident. Same pipeline as a detection: alarm, inbox, portal.
  const createIncident = ({ type, severity, cam, desc }) => {
    const now = Date.now();
    const no = incidents.reduce((n, i) => Math.max(n, Number(String(i.id).split("-")[1]) || 0), 0) + 1;
    const id = "INC-" + no;
    const inc = {
      id,
      type,
      severity,
      cam,
      desc,
      tag: TYPES[type].label.toUpperCase(),
      createdAt: now,
      status: "new",
      assignee: null,
      resolvedAt: null,
      image: null,
      demo: true,
      timeline: [{ id: id + "-0", at: now, actor, kind: "detected", text: "Reported by " + actor + " · " + cam, note: "" }],
    };
    setIncidents((list) => [inc, ...list]);
    log("Incident created", id + " · " + TYPES[type].label + " · " + cam);
    toast(id + " created");
    setSheet(null);
  };
  const attachImage = (id, image) => update(id, "image", { image });
  const startExport = (list, filtered) => {
    setExp({ csv: toCsv(list), count: list.length, filtered });
    setSheet("export");
  };

  const badge = Math.max(0, 4 - flagged.length);
  const unread = unreadCount(notifs);
  const accessWaiting = pendingRequests().length;
  const badges = { cam: badge, emg: open, notifs: unread, access: accessWaiting };
  const topInc = [...incidents].filter(isActive).sort(byPriority)[0];
  const shown = incId != null ? incidents.find((i) => i.id === incId) : null;
  const alarmInc = alarmId ? incidents.find((i) => i.id === alarmId) : null;

  return (
    <div className="app">
      {splash && <Splash onDone={() => setSplash(false)} />}
      <div className={"top" + (user ? "" : " out")}>
        <div className="logo">
          <svg className="logo-mark" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="17.5" fill="rgba(200,245,90,.08)" stroke="currentColor" strokeWidth="2" />
            <circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="1" opacity=".3" />
            <g className="logo-sweep">
              <path d="M20 20 L20 4 A16 16 0 0 1 31.5 8.5 Z" fill="currentColor" opacity=".18" />
              <line x1="20" y1="20" x2="20" y2="4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </g>
            <circle cx="26.5" cy="12.5" r="1.6" fill="currentColor" />
            <circle cx="20" cy="20" r="1.8" fill="currentColor" />
          </svg>
          terra <small>SECURITY</small>
        </div>
        {user && !memberMode && <span className={"pill" + (mode === "disarmed" ? " dim" : "")}>{mode}</span>}
        <button
          className="sq lang"
          aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
          title={lang === "ar" ? "English" : "العربية"}
          onClick={toggleLang}
        >
          <span className="lang-t">{lang === "ar" ? "EN" : "ع"}</span>
        </button>
        {user && !memberMode && (
          <button className="sq" aria-label="Alerts" onClick={() => setSheet("alerts")}>
            🔔{open > 0 && <b>{open}</b>}
          </button>
        )}
        <button
          className="sq"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <ThemeIcon dark={theme === "dark"} />
        </button>
        {user ? (
          <button className="sq acc" aria-label="Account" onClick={() => setSheet("account")}>
            {user.photo ? <img src={user.photo} alt="" /> : <Person />}
          </button>
        ) : (
          <button className="hb lime" onClick={openAuth}>Log in</button>
        )}
      </div>

      <div className="main" key={(memberMode ? "portal-" + ptab : tab) + "-" + navKey}>
        {!user ? (
          <LockScreen onLogin={openAuth} />
        ) : memberMode ? (
          <SecurityPortal
            user={user}
            view={ptab}
            onNav={goPortal}
            incidents={incidents}
            notifs={notifs}
            team={TEAM}
            onAct={memberAct}
            onResolve={memberResolve}
            onNotifRead={(id) => setNotifs((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n)))}
            onNotifClear={(ids) => clearNotifs(ids)}
            onReadAll={() => setNotifs((l) => l.map((n) => ({ ...n, read: true })))}
            onTestSound={async () => {
              const ok = await previewAlarm();
              toast(ok ? "Playing the alarm siren…" : "Sound is blocked. Raise the device volume and tap again.", ok ? undefined : "err");
            }}
            toast={toast}
          />
        ) : (
        <>
        <div hidden={incId != null}>
          {tab === "dash" && (
            <Dashboard
              user={user}
              go={go}
              mode={mode}
              setMode={setMode}
              open={open}
              incidents={incidents}
              flagged={flagged}
              acts={acts}
              setSheet={setSheet}
              toast={toast}
              openIncident={openIncident}
              onTestSound={async () => {
                const ok = await previewAlarm();
                toast(ok ? "Playing the alarm siren…" : "Sound is blocked. Raise the device volume and tap again.", ok ? undefined : "err");
              }}
            />
          )}
          {tab === "cam" && <Cameras openCam={openCam} flagged={flagged} toast={toast} initial={preset} />}
          {tab === "map" && (
            <MapTab openCam={openCam} incidents={incidents} flagged={flagged} focus={focus} openIncident={openIncident} goCameras={goCameras} toast={toast} />
          )}
          {tab === "emg" && <Emergency incidents={incidents} onAct={onAct} openIncident={openIncident} toast={toast} initial={preset} />}
          {tab === "hist" && <History incidents={incidents} openIncident={openIncident} onExport={startExport} toast={toast} initial={preset} />}
          {tab === "cont" && <Contacts team={TEAM} toast={toast} />}
          {tab === "team" && (
            <Team team={TEAM} user={user} onChange={() => setTeamV((v) => v + 1)} toast={toast} />
          )}
          {tab === "access" && <Access user={user} toast={toast} />}
          {tab === "notifs" && (
            <Notifications
              items={notifs}
              incidents={incidents}
              prefs={prefs}
              setPrefs={setPrefs}
              escalations={escalations}
              team={TEAM}
              onRead={(id) => setNotifs((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n)))}
              onReadAll={() => setNotifs((l) => l.map((n) => ({ ...n, read: true })))}
              onDelete={(id) => setNotifs((l) => l.filter((n) => n.id !== id))}
              onClearAll={() => {
                clearNotifs();
                toast("Notifications cleared");
              }}
              onOpen={openIncident}
              toast={toast}
            />
          )}
        </div>
        {incId != null && (
          <IncidentDetails
            inc={shown}
            id={incId}
            backLabel={TITLES[tab]}
            onBack={() => setIncId(null)}
            onAct={onAct}
            openCam={openCam}
            showOnMap={(id) => go("map", { focus: id })}
            onImage={attachImage}
            toast={toast}
          />
        )}
        </>
        )}
      </div>

      <div className="nav" style={user ? undefined : { display: "none" }}>
        {memberMode
          ? PORTAL_TABS.map(([k, i, l]) => {
              const n =
                k === "alerts"
                  ? incidents.filter((i) => i.status !== "resolved").length
                  : k === "inbox"
                    ? portalUnread(notifs, incidents, user)
                    : 0;
              return (
                <button
                  key={k}
                  className={ptab === k ? "on" : ""}
                  aria-current={ptab === k ? "page" : undefined}
                  onClick={() => goPortal(k)}
                >
                  <i>{i}{n > 0 && <b>{n}</b>}</i>
                  {l}
                </button>
              );
            })
          : TABS.map(([k, i, l]) => (
              <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}>
                <i>{i}{badges[k] > 0 && <b>{badges[k]}</b>}</i>
                {l}
              </button>
            ))}
      </div>

      {sheet === "auth" && <AuthSheet onClose={() => setSheet(null)} onDone={onAuth} />}
      {sheet === "account" && user && (
        <AccountSheet user={user} onClose={() => setSheet(null)} saveUser={saveUser} logout={logout} toast={toast} />
      )}
      {sheet === "alerts" && (
        <AlertsSheet
          open={open}
          incidents={incidents}
          onAck={ackOne}
          ackAll={ackAll}
          onOpen={openIncident}
          onCenter={() => go("emg")}
          onSimulate={simulateAlert}
          onNew={() => setSheet("new")}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "new" && <NewIncidentSheet onClose={() => setSheet(null)} onCreate={createIncident} />}
      {sheet === "emergency" && (
        <EmergencySheet
          inc={topInc}
          onClose={() => setSheet(null)}
          onCall={() => {
            setSheet(null);
            log("Emergency call placed", "Fire / Civil Protection · 180");
            toast("Call logged · dialling 180");
          }}
        />
      )}
      {sheet === "cam" && cam && (
        <CameraSheet
          cam={cam}
          flagged={flagged}
          incidents={incidents}
          onClose={() => setSheet(null)}
          toast={toast}
          onOpenIncident={openIncident}
          onShowMap={(id) => go("map", { focus: id })}
          onReport={(id) => {
            setRep({ ...rep, cam: id });
            setSheet("report");
          }}
        />
      )}
      {sheet === "report" && (
        <ReportSheet
          rep={rep}
          setRep={setRep}
          onClose={() => setSheet("cam")}
          onFlag={() => {
            setFlagged([...new Set([...flagged, rep.cam])]);
            log("Camera flagged", rep.cam + " · " + rep.why);
            setSheet(null);
            toast(rep.cam + " flagged for maintenance");
          }}
        />
      )}
      {sheet === "assign" && target && <AssignSheet inc={target} onPick={doAssign} onClose={() => setSheet(null)} />}
      {sheet === "resolve" && target && <ResolveSheet inc={target} onConfirm={doResolve} onClose={() => setSheet(null)} />}
      {sheet === "export" && exp && <ExportSheet {...exp} toast={toast} onClose={() => setSheet(null)} />}
      {sheet === "activity" && <ActivitySheet acts={acts} onClose={() => setSheet(null)} />}
      {sheet === "team" && <TeamSheet incidents={incidents} onClose={() => setSheet(null)} />}
      {alarmInc && (
        <AlarmNotification
          inc={alarmInc}
          soundOn={prefs.sound}
          onToggleSound={() => setPrefs({ ...prefs, sound: !prefs.sound })}
          onStop={stopAlarm}
          onAck={ackFromAlarm}
          onView={(id) => {
            setAlarmId(null);
            if (memberMode) goPortal("alerts");
            else openIncident(id);
          }}
        />
      )}
      {msg && <div className={"toast" + (msg.kind === "err" ? " err" : "")} role="status" key={msg.id}>{msg.m}</div>}
    </div>
  );
}
