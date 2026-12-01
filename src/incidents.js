import { CAMERAS, FLOOR_NAMES, camById, camState } from "./data.js";
import { TEAM } from "./team.js";
import { store } from "./utils.js";

export const TYPES = {
  fire: { label: "Fire", icon: "♨" },
  accident: { label: "Accident", icon: "✚" },
  intrusion: { label: "Intrusion", icon: "⚠" },
  violence: { label: "Violence", icon: "✋" },
  suspicious: { label: "Suspicious Activity", icon: "◉" },
  other: { label: "Other Emergency", icon: "⚑" },
};
export const SEVERITIES = {
  critical: { label: "Critical", rank: 0 },
  high: { label: "High", rank: 1 },
  medium: { label: "Medium", rank: 2 },
  low: { label: "Low", rank: 3 },
};
export const STATUSES = {
  new: { label: "New" },
  acknowledged: { label: "Acknowledged" },
  in_progress: { label: "In Progress" },
  resolved: { label: "Resolved" },
};

export const isActive = (i) => i.status !== "resolved";
export const memberOf = (id) => TEAM.find((m) => m.id === id) || null;
export const camOf = (i) => camById(i.cam);
export const locationOf = (i) => (camOf(i) ? camOf(i).zone : "Unknown location");
export const floorOf = (i) => (camOf(i) ? FLOOR_NAMES[camOf(i).fl] : "Unknown");

const MIN = 60000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/* ---------- formatting ---------- */
export const fmtDateTime = (t) =>
  new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
export const fmtClock = (t) => new Date(t).toLocaleTimeString("en-GB", { hour12: false });
export const rel = (t, now = Date.now()) => {
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return Math.max(1, Math.floor(s / 60)) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
};
export const fmtDur = (ms) => {
  if (ms == null) return "—";
  const s = Math.round(ms / 1000);
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m " + String(s % 60).padStart(2, "0") + "s";
  return Math.floor(m / 60) + "h " + (m % 60) + "m";
};
const dayKey = (t) => {
  const d = new Date(t);
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
};

/* ---------- actions (pure) ---------- */
const entry = (inc, kind, actor, text, now, note) => ({
  id: inc.id + "-" + inc.timeline.length,
  at: now,
  actor,
  kind,
  text,
  note: note || "",
});

// Returns a new incident, or the same one when the transition is not allowed.
export function applyAction(inc, action, { actor = "Operator", member, note, image, now = Date.now() } = {}) {
  if (inc.status === "resolved") return inc;
  const add = (patch, kind, text, n) => ({ ...inc, ...patch, timeline: [...inc.timeline, entry(inc, kind, actor, text, now, n)] });
  switch (action) {
    case "acknowledge":
      return inc.status === "new" ? add({ status: "acknowledged" }, "acknowledged", "Incident acknowledged") : inc;
    case "assign":
      return member && member.id !== inc.assignee
        ? add({ assignee: member.id }, "assigned", "Assigned to " + member.name + " (" + member.role + ")")
        : inc;
    case "progress":
      return inc.status === "in_progress" ? inc : add({ status: "in_progress" }, "in_progress", "Marked in progress", note);
    case "resolve":
      return add({ status: "resolved", resolvedAt: now }, "resolved", "Incident resolved", note);
    case "image":
      return image ? add({ image }, "image", "Incident image attached") : inc;
    default:
      return inc;
  }
}

/* ---------- stats ---------- */
export const responseMs = (i) => {
  const e = i.timeline.find((t) => t.kind !== "detected" && t.kind !== "image");
  return e ? e.at - i.createdAt : null;
};

export function computeStats(incidents, flagged = []) {
  const states = CAMERAS.map((c) => camState(c, flagged));
  const n = (s) => states.filter((x) => x === s).length;
  const total = CAMERAS.length;
  const offline = n("off");
  const flag = n("flag");
  const connected = total - offline - flag;
  const active = incidents.filter(isActive);
  const times = incidents.map(responseMs).filter((x) => x != null);
  const ages = CAMERAS.filter((c) => c.age != null).map((c) => c.age);
  return {
    total,
    offline,
    connected,
    fresh: n("fresh"),
    stale: n("stale"),
    flag,
    health: Math.round((connected / total) * 100),
    avgAge: ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : null,
    active: active.length,
    critical: active.filter((i) => i.severity === "critical").length,
    high: active.filter((i) => i.severity === "high").length,
    resolved: incidents.length - active.length,
    team: TEAM.length,
    avgResp: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
  };
}

export const byType = (incidents) =>
  Object.entries(TYPES).map(([k, t]) => ({ key: k, label: t.label, value: incidents.filter((i) => i.type === k).length }));

export function perDay(incidents, days = 7, now = Date.now()) {
  return Array.from({ length: days }, (_, k) => {
    const t = now - (days - 1 - k) * DAY;
    return {
      label: k === days - 1 ? "Today" : new Date(t).toLocaleDateString("en-GB", { weekday: "short" }),
      value: incidents.filter((i) => dayKey(i.createdAt) === dayKey(t)).length,
    };
  });
}

// Rolling 7-day windows ending now: "3w ago" ... "This wk".
export function perWeek(incidents, weeks = 4, now = Date.now()) {
  return Array.from({ length: weeks }, (_, k) => {
    const end = now - (weeks - 1 - k) * 7 * DAY;
    const start = end - 7 * DAY;
    return {
      label: k === weeks - 1 ? "This wk" : weeks - 1 - k + "w ago",
      value: incidents.filter((i) => i.createdAt > start && i.createdAt <= end).length,
    };
  });
}

/* ---------- filtering / sorting ---------- */
export const EMPTY_FILTERS = { q: "", type: "", severity: "", status: "", from: "", to: "" };

export const dateRangeError = (f) => (f.from && f.to && f.from > f.to ? "The “From” date is after the “To” date." : "");

export function filterIncidents(list, f) {
  if (dateRangeError(f)) return [];
  const q = f.q.trim().toLowerCase();
  const from = f.from ? new Date(f.from + "T00:00:00").getTime() : -Infinity;
  const to = f.to ? new Date(f.to + "T23:59:59.999").getTime() : Infinity;
  return list.filter((i) => {
    const c = camOf(i);
    const hay = [i.id, i.cam, c ? c.name : "", locationOf(i), i.desc, TYPES[i.type].label].join(" ").toLowerCase();
    return (
      (!q || hay.includes(q)) &&
      (!f.type || i.type === f.type) &&
      (!f.severity || i.severity === f.severity) &&
      (!f.status || i.status === f.status) &&
      i.createdAt >= from &&
      i.createdAt <= to
    );
  });
}

// Active first, then by severity, then newest.
export const byPriority = (a, b) =>
  Number(isActive(b)) - Number(isActive(a)) || SEVERITIES[a.severity].rank - SEVERITIES[b.severity].rank || b.createdAt - a.createdAt;
export const byNewest = (a, b) => b.createdAt - a.createdAt;

/* ---------- CSV ---------- */
const cell = (v) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // avoid spreadsheet formula injection
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export function toCsv(list) {
  const head = ["Incident ID", "Type", "Severity", "Status", "Camera ID", "Camera Name", "Location", "Floor", "Date and Time", "Description", "Assigned To", "Resolved At", "Data Source"];
  const rows = list.map((i) => {
    const c = camOf(i);
    const m = memberOf(i.assignee);
    return [
      i.id,
      TYPES[i.type].label,
      SEVERITIES[i.severity].label,
      STATUSES[i.status].label,
      i.cam,
      c ? c.name : "",
      locationOf(i),
      floorOf(i),
      new Date(i.createdAt).toISOString(),
      i.desc,
      m ? m.name : "Unassigned",
      i.resolvedAt ? new Date(i.resolvedAt).toISOString() : "",
      i.demo ? "Demo data" : "Live",
    ];
  });
  return "\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/* ---------- DEMO seed data ---------- */
// The first four incidents come from the original ALERTS0 list. The rest are sample history.
// Everything here is demo data and is flagged `demo: true` so the UI can label it.
export function seedIncidents(now = Date.now()) {
  const build = (id, type, severity, cam, desc, agoMs, steps = [], tag) => {
    const createdAt = now - agoMs;
    const inc = { id, type, severity, cam, desc, tag, createdAt, status: "new", assignee: null, resolvedAt: null, image: null, demo: true, timeline: [] };
    inc.timeline.push({ id: id + "-0", at: createdAt, actor: "System", kind: "detected", text: "Detected by " + cam + " · " + camById(cam).name, note: "" });
    let cur = inc;
    steps.forEach(([after, mi, action, note]) => {
      const m = TEAM[mi] || TEAM[0];
      cur = applyAction(cur, action, { actor: m.name, member: m, note, now: createdAt + after * MIN });
    });
    return cur;
  };
  // ack at `a` min, assign, in progress, resolve at `r` min
  const std = (a, mi, r, note) => [[a, mi, "acknowledge"], [a + 1, mi, "assign"], [a + 3, mi, "progress"], [r, mi, "resolve", note]];

  const list = [
    build("INC-1016", "fire", "critical", "CAM-14", "Smoke signature detected near the boiler intake.", 2 * MIN, [], "FIRE"),
    build("INC-1015", "intrusion", "high", "CAM-07", "Person on foot inside the vehicle ramp after hours.", 9 * MIN, [], "INTRUSION"),
    build("INC-1014", "suspicious", "medium", "CAM-04", "Movement in a corridor that is normally empty at night.", 14 * MIN, [], "MOTION"),
    build("INC-1013", "other", "low", "CAM-06", "Camera housing nudged, view angle shifted by 6 degrees.", 38 * MIN, [[3, 1, "acknowledge"]], "TAMPER"),
    build("INC-1012", "accident", "high", "CAM-05", "Person reported down near the elevator bank.", 5 * HOUR, [[2, 0, "acknowledge"], [3, 2, "assign"], [6, 2, "progress", "First aider on site"]]),
    build("INC-1011", "intrusion", "high", "CAM-02", "Side door held open, unidentified person entered the lobby.", 26 * HOUR, std(4, 2, 24, "Visitor identified and escorted to reception.")),
    build("INC-1010", "accident", "medium", "CAM-08", "Vehicle scraped a pillar on parking level 1.", 2 * DAY, std(8, 3, 40, "Details exchanged, damage report filed.")),
    build("INC-1009", "violence", "critical", "CAM-01", "Altercation between two people in the lobby.", 3 * DAY + 2 * HOUR, std(1, 0, 18, "Parties separated, incident report filed.")),
    build("INC-1008", "suspicious", "low", "CAM-10", "Unattended bag left on the restaurant terrace.", 4 * DAY, std(5, 2, 22, "Owner came back for the bag.")),
    build("INC-1007", "fire", "medium", "CAM-12", "Smoke alarm triggered by kitchen steam near the lounge.", 5 * DAY + 3 * HOUR, std(2, 4, 15, "False alarm, no fire.")),
    build("INC-1006", "other", "low", "CAM-13", "Roof access door left unlocked.", 6 * DAY, std(12, 4, 30, "Door locked and checked.")),
    build("INC-1005", "intrusion", "high", "CAM-06", "Two people climbing the service yard fence.", 9 * DAY, std(3, 2, 35, "Left the area before the patrol arrived.")),
    build("INC-1004", "accident", "low", "CAM-11", "Water spill in meeting room 2.", 12 * DAY, std(10, 1, 45, "Cleaned up, wet floor sign placed.")),
    build("INC-1003", "suspicious", "medium", "CAM-03", "Person photographing the main entrance for a long time.", 16 * DAY, std(6, 2, 28, "Tourist, no further action.")),
    build("INC-1002", "fire", "high", "CAM-14", "Overheated panel in the plant room.", 22 * DAY, std(2, 4, 55, "Panel isolated, maintenance ticket raised.")),
    build("INC-1001", "other", "low", "CAM-09", "Stairwell door alarm triggered repeatedly.", 27 * DAY, std(9, 3, 40, "Faulty door sensor, replaced.")),
    // Part 3: sample incidents already assigned to the demo security members, so the
    // Security Portal opens with real work in it.
    build("INC-1018", "suspicious", "high", "CAM-08", "Unattended vehicle idling by the parking barrier for 25 minutes.", 25 * MIN, [], "SUSPICIOUS"),
    build("INC-1017", "accident", "medium", "CAM-11", "Slip and fall reported by the meeting room 2 door.", 70 * MIN, [], "ACCIDENT"),
  ];

  // Acknowledge and assign the two demo incidents to Security 1 and Security 2.
  const preassigned = [
    ["INC-1018", "security1@terra.security"],
    ["INC-1017", "security2@terra.security"],
  ];
  return list.map((i) => {
    const hit = preassigned.find(([id]) => id === i.id);
    const m = hit && TEAM.find((x) => String(x.email).toLowerCase() === hit[1]);
    if (!m) return i;
    const acked = applyAction(i, "acknowledge", { actor: m.name, now: i.createdAt + 2 * MIN });
    return applyAction(acked, "assign", { actor: "Admin 1", member: m, now: i.createdAt + 3 * MIN });
  });
}

/* ---------- persistence ---------- */
// Incidents live in this browser so a refresh does not wipe the demo. The key is
// separate from every other saved setting, and a missing/corrupt value falls back
// to the seed instead of overwriting anything.
const INC_KEY = "terra_incidents_v1";

export function loadIncidents() {
  const saved = store.get(INC_KEY, null);
  const ok =
    Array.isArray(saved) &&
    saved.length > 0 &&
    saved.every((i) => i && typeof i.id === "string" && Array.isArray(i.timeline) && TYPES[i.type] && SEVERITIES[i.severity]);
  return ok ? saved : seedIncidents();
}

export const saveIncidents = (list) => store.set(INC_KEY, list);
