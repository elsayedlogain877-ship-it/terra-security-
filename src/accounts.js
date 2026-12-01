import { TEAM } from "./team.js";
import { store, hash } from "./utils.js";
import { accessOk } from "./access.js";

/**
 * Accounts and roles.
 *
 * Two kinds of people use Terra Security:
 *  - Administrators: full control of the system (dashboard, cameras, team, incidents).
 *  - Security Members: the responder portal (alerts, assigned incidents, contacts).
 *
 * A stored account (terra_users) always wins. A demo team member can also sign in
 * with the shared demo password, so the sample roster is usable without setup.
 */

export const ADMIN = "Admin";
export const MEMBER = "Security Member";
export const DEMO_PW = "terra123";

export const norm = (e) => String(e || "").trim().toLowerCase();

// Shown on the sign-in sheet so the two experiences can be tried without setup.
export const DEMO_LOGINS = [
  { role: "Administrator", email: "admin1@terra.security" },
  { role: "Security member", email: "security1@terra.security" },
  { role: "Security member", email: "security2@terra.security" },
];

export const memberByEmail = (email) =>
  TEAM.find((m) => norm(m.email) === norm(email)) || null;

/** Resolve an email to a usable user object, or null when nobody matches. */
export function accountFor(email, users = store.get("terra_users", [])) {
  const e = norm(email);
  if (!e) return null;
  const stored = users.find((u) => norm(u.email) === e) || null;
  const m = memberByEmail(e);
  const active = m && m.active ? m : null;
  const name = (stored && stored.name) || (active && active.name) || "";
  if (!name) return null;
  return {
    name,
    email: e,
    role: active ? active.role : stored ? stored.role : MEMBER,
    photo: (stored && stored.photo) || null,
    since: (stored && stored.since) || Date.now(),
    memberId: active ? active.id : null,
  };
}

/** Sign in with a stored password, or a demo team account with the demo password. */
export async function signIn(email, password) {
  const e = norm(email);
  const users = store.get("terra_users", []);
  const stored = users.find((u) => norm(u.email) === e);
  if (stored) {
    const h = await hash(password);
    if (h !== stored.h) return { error: "Wrong email or password." };
    return { user: accountFor(e, users) };
  }
  const m = memberByEmail(e);
  if (m && m.active && password === DEMO_PW) {
    return { user: accountFor(e, users) };
  }
  return { error: "Wrong email or password." };
}

/**
 * The signed-in user, restored from the stored session.
 *
 * The session carries the confirmation the person entered with (a backend ticket
 * for an administrator, an approved QR pass for a member). Without a still-valid
 * confirmation there is no user, so a session alone never opens the app.
 */
export const sessionUser = () => {
  const s = store.get("terra_session", null);
  if (!s || typeof s !== "object" || !s.email || !s.pass) return null;
  if (!accessOk(s.email, s.pass)) return null;
  return accountFor(s.email);
};

export const isAdmin = (u) => !!u && u.role === ADMIN;
export const isMember = (u) => !!u && !isAdmin(u);
