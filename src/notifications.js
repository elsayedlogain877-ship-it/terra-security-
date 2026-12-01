import { TYPES, SEVERITIES, camOf, locationOf, fmtDateTime } from "./incidents.js";

export const NOTIF_CATS = {
  critical: "Critical alert",
  escalation: "Escalation",
  assignment: "Assignment",
  system: "System",
};

export const ESCALATION_OPTIONS = [30, 60, 120, 300];

let seq = 0;
const nid = () => "N" + Date.now().toString(36) + "-" + (seq++).toString(36);

export const unreadCount = (list) => list.filter((n) => !n.read).length;

/** Notification created for a newly received incident. `key` prevents duplicates. */
export function incidentNotification(inc) {
  const c = camOf(inc);
  const cat = inc.severity === "critical" ? "critical" : "system";
  return {
    id: nid(),
    key: inc.id + ":" + cat,
    incidentId: inc.id,
    cat,
    title: `${TYPES[inc.type].label} · ${inc.id}`,
    body: `${SEVERITIES[inc.severity].label} · ${c ? c.name : inc.cam} · ${locationOf(inc)} · ${fmtDateTime(inc.createdAt)}`,
    at: inc.createdAt,
    read: false,
    demo: true,
  };
}

export function assignmentNotification(inc, member) {
  return {
    id: nid(),
    key: inc.id + ":assignment:" + member.id,
    incidentId: inc.id,
    cat: "assignment",
    title: `${member.name} assigned to ${inc.id}`,
    body: `${TYPES[inc.type].label} · ${locationOf(inc)} · assignment recorded in the incident timeline.`,
    at: Date.now(),
    read: false,
    demo: true,
  };
}

export function escalationNotification(inc, minutes, recipients) {
  return {
    id: nid(),
    key: inc.id + ":escalation",
    incidentId: inc.id,
    cat: "escalation",
    title: `Escalated: ${inc.id} still unacknowledged`,
    body: `Critical ${TYPES[inc.type].label.toLowerCase()} open for ${minutes} min. Prepared for ${recipients.length} team member${recipients.length === 1 ? "" : "s"}${recipients.length ? " (" + recipients.map((r) => r.name).join(", ") + ")" : ""} — demo only, nothing is sent.`,
    at: Date.now(),
    read: false,
    demo: true,
  };
}

/** Seed the Notifications page from the incidents that are already open. */
export function seedNotifications(incidents) {
  return incidents
    .filter((i) => i.status !== "resolved")
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8)
    .map((i) => {
      const n = incidentNotification(i);
      return { ...n, id: nid(), key: n.key };
    });
}
