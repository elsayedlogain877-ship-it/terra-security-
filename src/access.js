import { store } from "./utils.js";

/**
 * Access gate — "no access without confirmation".
 *
 * Nothing in Terra Security opens on its own. Every sign-in creates a record
 * here, and the app only renders once that record is confirmed:
 *
 *  - Administrators: `confirmAdministrator()` performs the backend check. In this
 *    prototype the check is simulated (a short delay, then confirmed); in a real
 *    deployment this is the single place a POST /api/access/confirm call belongs.
 *  - Security members: they upload a photo of their ID card and receive a one-time
 *    QR pass. The pass stays pending until the control room scans it (Access page)
 *    or declines it. Only an approved pass lets a member in.
 *
 * Everything is persisted in this browser so the demo survives a reload.
 */

const REQ_KEY = "terra_access_requests_v1";
const OK_KEY = "terra_backend_ok_v1";
const CHANNEL = "terra:access";

export const normEmail = (e) => String(e || "").trim().toLowerCase();

const list = (key) => {
  const v = store.get(key, []);
  return Array.isArray(v) ? v : [];
};

const listeners = new Set();
const emit = () => {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {}
  });
  try {
    window.dispatchEvent(new Event(CHANNEL));
  } catch (e) {}
};

/** Subscribe to request changes made in this tab. Returns an unsubscribe function. */
export const onAccess = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// Unambiguous alphabet: no O/0, I/1 or S/5 to mistype while scanning.
const ALPHABET = "ACDEFGHJKLMNPQRTUVWXY34679";

export const newCode = () => {
  const bytes = new Uint8Array(8);
  try {
    crypto.getRandomValues(bytes);
  } catch (e) {
    for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const s = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
};

/** The digits/letters of a code, without the dash: what a scanned QR contains. */
export const plainCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/* ---------------- requests ---------------- */

/** Every access request, newest first. */
export const requests = () => list(REQ_KEY).slice().sort((a, b) => b.at - a.at);

export const pendingRequests = () => requests().filter((r) => r.status === "pending");

export const requestById = (id) => requests().find((r) => r.id === id) || null;

export const requestByCode = (code) => {
  const k = plainCode(code);
  if (!k) return null;
  return requests().find((r) => plainCode(r.code) === k) || null;
};

export const latestFor = (email) =>
  requests().find((r) => normEmail(r.email) === normEmail(email)) || null;

/** The approved pass a member carries. */
export const approvedFor = (email) =>
  requests().find((r) => normEmail(r.email) === normEmail(email) && r.status === "approved") || null;

/**
 * A security member asks to come in. An ID card photo is required: the control
 * room checks it before confirming. Re-submitting the same email reuses the
 * pending request instead of stacking duplicates.
 */
export function submitRequest({ email, name, photo, idPhoto, role }) {
  const e = normEmail(email);
  const all = list(REQ_KEY);
  const open = all.find((r) => normEmail(r.email) === e && r.status === "pending");
  if (open) return open;
  const req = {
    id: "REQ-" + Date.now().toString(36).toUpperCase(),
    code: newCode(),
    role: role || "Security Member",
    name: String(name || "").trim(),
    email: e,
    photo: photo || null,
    idPhoto: idPhoto || null,
    at: Date.now(),
    status: "pending",
    decidedAt: null,
    decidedBy: "",
    note: "",
  };
  store.set(REQ_KEY, [req, ...all]);
  emit();
  return req;
}

/** Confirm or decline a request. Only an approved request produces a working pass. */
export function decideRequest(id, status, by, note = "") {
  let out = null;
  store.set(
    REQ_KEY,
    list(REQ_KEY).map((r) => {
      if (r.id !== id) return r;
      out = { ...r, status, decidedAt: Date.now(), decidedBy: by || "Control room", note };
      return out;
    })
  );
  emit();
  return out;
}

export const clearRequests = () => {
  store.set(REQ_KEY, []);
  emit();
};

/* ---------------- backend confirmation ---------------- */

const passes = () => {
  const v = store.get(OK_KEY, {});
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
};

const newTicket = () => {
  const bytes = new Uint8Array(16);
  try {
    crypto.getRandomValues(bytes);
  } catch (e) {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return "bk_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/**
 * The backend check an administrator sign-in goes through.
 * Replace the body with the real API call; the UI already waits for it.
 */
export async function backendCheck() {
  await new Promise((r) => setTimeout(r, 1400));
  return { ok: true };
}

/** Ask the backend to confirm an administrator and keep the ticket it returns. */
export async function confirmAdministrator(email) {
  const res = await backendCheck();
  if (!res.ok) return { error: "This sign-in could not be confirmed. Try again." };
  const ticket = newTicket();
  store.set(OK_KEY, { ...passes(), [normEmail(email)]: ticket });
  return { pass: ticket };
}

/** True when this session's pass is still backed by a confirmation. */
export const accessOk = (email, pass) => {
  if (!pass) return false;
  if (passes()[normEmail(email)] === pass) return true;
  return !!requests().find(
    (r) => normEmail(r.email) === normEmail(email) && r.status === "approved" && r.code === pass
  );
};

export const signOutPass = (email) => {
  const all = { ...passes() };
  delete all[normEmail(email)];
  store.set(OK_KEY, all);
};

/** What the QR shows: readable by a human, and the code is typed into the Access page. */
export const qrPayload = (r) =>
  ["TERRA SECURITY · ACCESS PASS", r.code, r.name, r.email].join("\n");
