import { SEED_TEAM } from "./data.js";
import { store } from "./utils.js";

// Live security roster shared by every screen (assignment, team page, contacts).
// Seeded from the demo roster in data.js and persisted locally so that adding,
// editing or deleting a member is visible everywhere after a reload.
// v4: the seeded roster is Admin 1 – Admin 5 with no personal names.
const KEY = "terra_team_v4";

export const TEAM = [];

export const ROLES = ["Admin", "Security Manager", "Security Member"];

const normalize = (m) => ({
  id: String(m.id),
  name: String(m.name || "").trim(),
  role: ROLES.includes(m.role) ? m.role : "Security Member",
  title: String(m.title || "").trim(),
  phone: String(m.phone || "").trim(),
  email: String(m.email || "").trim(),
  notif: !!m.notif,
  active: m.active !== false,
});

// Demo responders used to carry personal names. A roster saved before the rename
// is updated in place so the old names never come back on an existing device.
const LEGACY_MEMBERS = [
  ["ahmed.hassan@terra.security", { name: "Security 1", email: "security1@terra.security" }],
  ["omar.mohamed@terra.security", { name: "Security 2", email: "security2@terra.security" }],
];

// The demo roster used to ship with made-up phone numbers. Those numbers belong to
// nobody, so they are cleared from a roster saved earlier. A real number typed by
// an administrator is left untouched.
const LEGACY_DEMO_PHONES = [
  "+20 100 111 2233", "+20 100 222 3344", "+20 100 333 4455", "+20 100 444 5566",
  "+20 100 555 6677", "+20 100 666 7788", "+20 100 777 8899",
];

function hydrate() {
  const saved = store.get(KEY, null);
  const rows = Array.isArray(saved) && saved.length ? saved : SEED_TEAM;
  const list = rows.map(normalize);
  LEGACY_MEMBERS.forEach(([email, next]) => {
    const m = list.find((x) => x.email.toLowerCase() === email);
    if (m) Object.assign(m, next);
  });
  list.forEach((m) => {
    if (LEGACY_DEMO_PHONES.includes(m.phone)) m.phone = "";
  });
  // Demo staff introduced in part 3 are appended to a roster saved earlier,
  // without touching the members already stored on this device.
  SEED_TEAM.forEach((seed) => {
    const email = String(seed.email || "").toLowerCase();
    if (!list.some((m) => m.email.toLowerCase() === email)) list.push(normalize(seed));
  });
  TEAM.splice(0, TEAM.length, ...list);
}
hydrate();

export const saveTeam = () => store.set(KEY, TEAM);

export const initials = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

export const nextId = () => {
  const max = TEAM.reduce((n, m) => Math.max(n, Number(String(m.id).replace(/\D/g, "")) || 0), 0);
  return "M" + (max + 1);
};

// Accepts local or international numbers written with spaces, dashes or brackets.
export const isPhone = (v) => /^\+?\d{8,15}$/.test(String(v).replace(/[\s()\-.]/g, ""));
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());

export const phoneHref = (v) => "tel:" + String(v).replace(/[^\d+]/g, "");

export function validateMember(m, all = TEAM) {
  const err = {};
  if (!m.name || m.name.trim().length < 2) err.name = "Enter the member's full name.";
  // A phone number is optional: the demo roster carries none at all.
  if (m.phone && !isPhone(m.phone)) err.phone = "Enter a valid phone number (8–15 digits, e.g. +20 100 123 4567).";
  if (!m.email) err.email = "Email is required.";
  else if (!isEmail(m.email)) err.email = "Enter a valid email address.";
  else if (all.some((x) => x.id !== m.id && x.email.toLowerCase() === m.email.trim().toLowerCase())) err.email = "Another member already uses this email.";
  if (!ROLES.includes(m.role)) err.role = "Choose a role.";
  return err;
}

// Members who opted in to emergency notifications and are active.
export const notifiable = (team = TEAM) => team.filter((m) => m.active && m.notif);
