import { useEffect, useRef, useState } from "react";
import Sheet from "./Sheet.jsx";
import PhotoPick from "./PhotoPick.jsx";
import Qr from "./Qr.jsx";
import { store, hash, readImage } from "../utils.js";
import { ADMIN, DEMO_LOGINS, DEMO_PW, signIn } from "../accounts.js";
import {
  submitRequest,
  requestById,
  confirmAdministrator,
  qrPayload,
  onAccess,
} from "../access.js";

/**
 * Sign-in gate.
 *
 * Clicking "Log in" first asks who you are — administrator or security member —
 * and each door has its own requirements:
 *
 *  - Administrator: email and password, then the confirmation step.
 *  - Security member: email, password and a photo of the ID card. The request is
 *    created with a one-time QR pass and nobody is let in until the control room
 *    scans that code and confirms the card.
 *
 * `onDone(user, isNew)` is only ever called with a user whose session pass is
 * already confirmed.
 */

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function AuthSheet({ onClose, onDone }) {
  const [users, setUsers] = useState(() => store.get("terra_users", []));
  // Only one administrator is registered for this deployment (admin1@terra.security).
  // No additional administrators can be created from the sign-in screen.
  const hasAdmin = true;
  const [step, setStep] = useState("choose");
  const [setup, setSetup] = useState(false); // first administrator
  const [f, setF] = useState({ name: "", email: "", pw: "", pw2: "" });
  const [photo, setPhoto] = useState(null);
  const [idPhoto, setIdPhoto] = useState(null);
  const [err, setErr] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [req, setReq] = useState(null);
  const [okUser, setOkUser] = useState(null);
  const [granted, setGranted] = useState(null);
  const idRef = useRef(null);

  const up = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    setErr("");
  };

  const back = () => {
    setStep("choose");
    setSetup(false);
    setErr("");
    setReq(null);
    setOkUser(null);
    setBusy(false);
  };

  /* ---- security member: wait for the control room to confirm the request ---- */
  useEffect(() => {
    if (step !== "pending" || !req || granted) return;
    const sync = () => {
      const now = requestById(req.id);
      if (!now) return;
      setReq(now);
      if (now.status === "approved" && okUser) {
        setGranted({ user: okUser, pass: now.code, via: "control room" });
      }
    };
    sync();
    const t = setInterval(sync, 1200);
    const onStorage = (e) => {
      if (!e.key || e.key === "terra_access_requests_v1") sync();
    };
    window.addEventListener("storage", onStorage);
    const off = onAccess(sync);
    return () => {
      clearInterval(t);
      window.removeEventListener("storage", onStorage);
      off();
    };
  }, [step, req && req.id, okUser, granted]);

  /* ---- confirmed: show the message, then enter ---- */
  useEffect(() => {
    if (!granted) return;
    setStep("granted");
    const t = setTimeout(() => onDone({ ...granted.user, pass: granted.pass }, !!granted.created), 1300);
    return () => clearTimeout(t);
  }, [granted]);

  const pickId = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      setIdPhoto(await readImage(file, 960));
      setErr("");
    } catch (x) {
      setErr(x.message);
    }
  };

  const enterAdmin = async () => {
    const email = f.email.trim().toLowerCase();
    const name = f.name.trim();
    if (setup && name.length < 2) return setErr("Enter the administrator's full name.");
    if (!EMAIL_RE.test(email)) return setErr("Enter a valid email address.");
    if (setup && f.pw.length < 6) return setErr("Password must be at least 6 characters.");
    if (setup && f.pw !== f.pw2) return setErr("Passwords don't match.");
    if (!f.pw) return setErr("Enter your password.");
    setErr("");
    setBusy(true);

    if (setup) {
      const list = store.get("terra_users", []);
      if (list.some((u) => u.email === email)) {
        setBusy(false);
        return setErr("An account with this email already exists.");
      }
      setStep("verifying");
      const out = await confirmAdministrator(email);
      setBusy(false);
      if (out.error) {
        setStep("admin");
        return setErr(out.error);
      }
      const u = { name, email, h: await hash(f.pw), photo, since: Date.now(), role: ADMIN };
      store.set("terra_users", [...list, u]);
      setUsers([...list, u]);
      setGranted({ user: { ...u, memberId: null }, pass: out.pass, created: true, via: "account" });
      return;
    }

    const res = await signIn(email, f.pw);
    if (res.error) {
      setBusy(false);
      return setErr(res.error);
    }
    if (res.user.role !== ADMIN) {
      setBusy(false);
      return setErr("This account is a security member. Go back and choose Security member.");
    }
    // Only the single registered administrator (admin1@terra.security, or any
    // account stored locally) signs in directly after the confirmation step. Every
    // other administrator on the roster must request access and wait for the
    // control room to approve it before entering.
    const isRegistered =
      email === "admin1@terra.security" ||
      store.get("terra_users", []).some((u) => String(u.email || "").trim().toLowerCase() === email);
    if (!isRegistered) {
      const r = submitRequest({
        email: res.user.email,
        name: res.user.name,
        photo: res.user.photo,
        idPhoto: null,
        role: res.user.role,
      });
      setBusy(false);
      setOkUser(res.user);
      setReq(r);
      setStep("pending");
      return;
    }
    setStep("verifying");
    const out = await confirmAdministrator(email);
    setBusy(false);
    if (out.error) {
      setStep("admin");
      return setErr(out.error);
    }
    setGranted({ user: res.user, pass: out.pass, via: "account" });
  };

  const enterMember = async () => {
    const email = f.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return setErr("Enter a valid email address.");
    if (!f.pw) return setErr("Enter your password.");
    if (!idPhoto) return setErr("Upload a photo of your ID card before continuing.");
    setErr("");
    setBusy(true);
    const res = await signIn(email, f.pw);
    if (res.error) {
      setBusy(false);
      return setErr(res.error);
    }
    if (res.user.role === ADMIN) {
      setBusy(false);
      return setErr("This account is an administrator. Go back and choose Administrator.");
    }
    const r = submitRequest({
      email: res.user.email,
      name: res.user.name,
      photo: res.user.photo,
      idPhoto,
      role: res.user.role,
    });
    setBusy(false);
    setOkUser(res.user);
    setReq(r);
    setStep("pending");
  };

  const useDemo = (email) => {
    setF({ ...f, email, pw: DEMO_PW });
    setErr("");
  };

  const demoList = DEMO_LOGINS.filter((d) =>
    step === "admin" ? d.role === "Administrator" : d.role === "Security member"
  );

  const head =
    step === "choose"
      ? { k: "Access", title: "Log in", sub: "Two doors, two checks. Choose who you are to continue." }
      : step === "admin"
        ? {
            k: setup ? "First administrator" : "Administrator",
            title: setup ? "Create administrator" : "Administrator sign-in",
            sub: setup
              ? "No administrator account exists on this device yet. Create the one account that can sign in."
              : "Email and password to open the dashboard.",
          }
        : step === "member"
          ? {
              k: "Security member",
              title: "Security sign-in",
              sub: "Your ID card photo is checked by the control room. You get a QR pass to show at the gate.",
            }
          : step === "verifying"
            ? { k: "Sign-in check", title: "Confirming sign-in", sub: "The dashboard opens in a moment." }
            : step === "granted"
              ? { k: "Access granted", title: "Confirmed", sub: "Your sign-in is confirmed." }
              : { k: "Access request", title: "Waiting for confirmation", sub: "Show this QR pass at the gate. You are let in only after it is scanned and approved." };

  return (
    <Sheet k={head.k} title={head.title} sub={head.sub} onClose={onClose}>
      {/* ---------------- 1. who is signing in ---------------- */}
      {step === "choose" && (
        <>
          <div className="doors">
            <button
              type="button"
              className="door"
              onClick={() => {
                setStep("admin");
                setSetup(!hasAdmin);
                setErr("");
              }}
            >
              <span className="door-ico" aria-hidden="true">⛨</span>
              <b>Administrator</b>
              <span className="sub">Control dashboard, cameras, team and access approvals.</span>
              <em>Continue →</em>
            </button>
            <button
              type="button"
              className="door"
              onClick={() => {
                setStep("member");
                setSetup(false);
                setErr("");
              }}
            >
              <span className="door-ico m" aria-hidden="true">◎</span>
              <b>Security member</b>
              <span className="sub">ID card photo, then a QR pass confirmed at the gate.</span>
              <em>Continue →</em>
            </button>
          </div>
        </>
      )}

      {/* ---------------- 2a. administrator ---------------- */}
      {step === "admin" && (
        <>
          {setup && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, margin: "18px 0 0" }}>
              <PhotoPick photo={photo} onPick={setPhoto} onError={setErr} />
              <span className="sub" style={{ margin: 0, fontSize: 12 }}>Administrator photo (optional)</span>
            </div>
          )}
          <div
            style={{ display: "flex", flexDirection: "column", gap: 12, margin: "16px 0 4px" }}
            onKeyDown={(e) => e.key === "Enter" && !busy && enterAdmin()}
          >
            {setup && (
              <input className="fld" placeholder="Full name" autoComplete="name" value={f.name} onChange={up("name")} />
            )}
            <input
              className="fld"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={f.email}
              onChange={up("email")}
              list="demo-admins"
            />
            <datalist id="demo-admins">
              {demoList.map((d) => (
                <option key={d.email} value={d.email} />
              ))}
            </datalist>
            <div className="pwrow">
              <input
                className="fld"
                type={show ? "text" : "password"}
                placeholder="Password"
                autoComplete={setup ? "new-password" : "current-password"}
                value={f.pw}
                onChange={up("pw")}
              />
              <button className="lnk" type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
            </div>
            {setup && (
              <input
                className="fld"
                type={show ? "text" : "password"}
                placeholder="Confirm password"
                autoComplete="new-password"
                value={f.pw2}
                onChange={up("pw2")}
              />
            )}
          </div>
          {err && <p className="err">{err}</p>}
          <button className="btn" style={{ marginTop: 18 }} disabled={busy} onClick={enterAdmin}>
            {busy ? "Checking…" : setup ? "Create account" : "Sign in"}
          </button>
          {!setup && !hasAdmin && (
            <button className="btn gh" style={{ marginTop: 10 }} onClick={() => { setSetup(true); setErr(""); }}>
              Create the first administrator
            </button>
          )}
          <button className="btn gh" style={{ marginTop: 10 }} onClick={back}>
            ← Back to the two doors
          </button>

          <div className="card" style={{ marginTop: 18, padding: "12px 14px" }}>
            <span className="lbl" style={{ marginTop: 0 }}>Demo administrator · password {DEMO_PW}</span>
            {demoList.map((d) => (
              <button key={d.email} className="member" style={{ padding: "10px 0" }} onClick={() => useDemo(d.email)}>
                <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                  <b>{d.role}</b>
                  <span className="mono" style={{ fontSize: 11 }}>{d.email}</span>
                </div>
                <span className="bdg">Use</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* ---------------- 2b. security member ---------------- */}
      {step === "member" && (
        <>
          <div
            style={{ display: "flex", flexDirection: "column", gap: 12, margin: "16px 0 4px" }}
            onKeyDown={(e) => e.key === "Enter" && !busy && enterMember()}
          >
            <input
              className="fld"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={f.email}
              onChange={up("email")}
              list="demo-members"
            />
            <datalist id="demo-members">
              {demoList.map((d) => (
                <option key={d.email} value={d.email} />
              ))}
            </datalist>
            <div className="pwrow">
              <input
                className="fld"
                type={show ? "text" : "password"}
                placeholder="Password"
                autoComplete="current-password"
                value={f.pw}
                onChange={up("pw")}
              />
              <button className="lnk" type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
            </div>
          </div>

          <span className="lbl">ID card photo · required</span>
          <div className="idcard">
            {idPhoto ? (
              <img src={idPhoto} alt="ID card preview" className="idcard-img" />
            ) : (
              <div className="idcard-img ph" aria-hidden="true">▤</div>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <button type="button" className="chip" onClick={() => idRef.current && idRef.current.click()}>
                📷 {idPhoto ? "Replace card photo" : "Upload card photo"}
              </button>
              <span className="sub" style={{ display: "block", fontSize: 11, marginTop: 6 }}>
                The whole card, readable. The control room checks it before confirming your pass.
              </span>
            </div>
            <input ref={idRef} type="file" accept="image/*" hidden onChange={pickId} />
          </div>

          {err && <p className="err">{err}</p>}
          <button className="btn" style={{ marginTop: 18 }} disabled={busy} onClick={enterMember}>
            {busy ? "Checking…" : "Request access"}
          </button>
          <button className="btn gh" style={{ marginTop: 10 }} onClick={back}>
            ← Back to the two doors
          </button>

          <div className="card" style={{ marginTop: 18, padding: "12px 14px" }}>
            <span className="lbl" style={{ marginTop: 0 }}>Demo member · password {DEMO_PW}</span>
            {demoList.map((d) => (
              <button key={d.email} className="member" style={{ padding: "10px 0" }} onClick={() => useDemo(d.email)}>
                <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                  <b>{d.role}</b>
                  <span className="mono" style={{ fontSize: 11 }}>{d.email}</span>
                </div>
                <span className="bdg">Use</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* ---------------- 3a. sign-in check ---------------- */}
      {step === "verifying" && (
        <div className="pend">
          <span className="spin-ring" aria-hidden="true" />
          <b>Confirming your sign-in…</b>
          <p className="sub">The dashboard opens in a moment.</p>
        </div>
      )}

      {/* ---------------- 3b. waiting for the gate ---------------- */}
      {step === "pending" && req && (
        <div className="pend">
          {req.status === "declined" ? (
            <>
              <span className="pend-ico bad" aria-hidden="true">✕</span>
              <b>Access declined</b>
              <p className="sub">
                {req.decidedBy || "The control room"} declined this request
                {req.note ? ": " + req.note : "."} Check your ID card photo and try again.
              </p>
              <button className="btn" onClick={() => { setStep("member"); setReq(null); setOkUser(null); setErr(""); }}>
                Try again
              </button>
            </>
          ) : (
            <>
              <div className="qrbox">
                <Qr value={qrPayload(req)} size={188} label={"Access QR for " + req.code} />
                <b className="mono qrcode-t">{req.code}</b>
                <span className="sub" style={{ fontSize: 11 }}>
                  Scan at the gate, or give this code to an administrator.
                </span>
              </div>
              <div className="pend-row">
                <span className="spin-ring sm" aria-hidden="true" />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b>Waiting for confirmation</b>
                  <span className="sub" style={{ display: "block", fontSize: 12 }}>
                    {req.name} · {req.role}
                  </span>
                </div>
              </div>
              <div className="card" style={{ padding: "10px 14px" }}>
                <div className="li" style={{ padding: "8px 0" }}>
                  <div className="ico">▤</div>
                  <div style={{ minWidth: 0 }}>
                    <b>ID card attached</b>
                    <span>{req.idPhoto ? "Ready for review" : "Missing"}</span>
                  </div>
                </div>
                <p className="sub" style={{ fontSize: 11, margin: "4px 0 0" }}>
                  An administrator approves it under <b>Access</b>. This screen updates on its own — you do not
                  need to log in twice.
                </p>
              </div>
              <button className="btn gh" onClick={() => setStep("member")}>Cancel request</button>
            </>
          )}
        </div>
      )}

      {/* ---------------- 3c. confirmed ---------------- */}
      {step === "granted" && granted && (
        <div className="pend">
          <span className="pend-ico ok" aria-hidden="true">✓</span>
          <b>Access confirmed</b>
          <p className="sub">
            {granted.via === "account"
              ? "Opening the dashboard…"
              : "The control room accepted your ID card. Your pass is " + granted.pass + ". Opening the portal…"}
          </p>
        </div>
      )}
    </Sheet>
  );
}
