import { useEffect, useState } from "react";
import PageHead from "../components/PageHead.jsx";
import Sheet from "../components/Sheet.jsx";
import Qr from "../components/Qr.jsx";
import { EmptyState } from "../components/Empty.jsx";
import { DemoTag } from "../components/Badges.jsx";
import { initials } from "../team.js";
import { rel, fmtDateTime } from "../incidents.js";
import { requests, requestByCode, decideRequest, onAccess, qrPayload } from "../access.js";

/**
 * Access — the control room side of the gate.
 *
 * Every security sign-in waits here with its ID card photo. Approving a request
 * confirms the pass the member is holding; declining sends them back. The code
 * box stands in for scanning the QR at the gate.
 */
export default function Access({ user, toast }) {
  const [rows, setRows] = useState(() => requests());
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [sel, setSel] = useState(null);
  const [view, setView] = useState("all");

  const sync = () => setRows(requests());

  useEffect(() => {
    const off = onAccess(sync);
    const onStorage = (e) => {
      if (!e.key || e.key === "terra_access_requests_v1") sync();
    };
    window.addEventListener("storage", onStorage);
    const t = setInterval(sync, 2500);
    return () => {
      off();
      clearInterval(t);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const open = rows.filter((r) => r.status === "pending");
  const closed = rows.filter((r) => r.status !== "pending");
  const shown = view === "pending" ? open : view === "closed" ? closed : rows;

  const scan = (e) => {
    e.preventDefault();
    const r = requestByCode(code);
    if (!r) {
      setErr("No access request matches that code.");
      return;
    }
    setErr("");
    setCode("");
    setSel(r);
  };

  const decide = (status) => {
    if (!sel) return;
    const out = decideRequest(sel.id, status, user ? user.name : "Control room");
    setSel(null);
    sync();
    toast(
      status === "approved"
        ? (out.name || out.email) + " confirmed · pass " + out.code
        : (out.name || out.email) + " declined"
    );
  };

  return (
    <div className="pg access">
      <PageHead
        k="Gate control"
        title="Access requests"
        sub="Nobody enters without a confirmation. Scan the member's QR pass, check the ID card, then approve or decline."
      >
        <DemoTag />
        <span className="bdg">{open.length} waiting</span>
      </PageHead>

      <form className="scan" onSubmit={scan}>
        <input
          className="fld mono"
          placeholder="Scan or type the pass code · e.g. 4F7K-2Q9M"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setErr("");
          }}
          aria-label="QR pass code"
        />
        <button className="btn" type="submit" style={{ width: "auto", padding: "0 20px" }}>
          Scan
        </button>
      </form>
      {err && <p className="err">{err}</p>}

      <div className="chips" role="group" aria-label="Filter access requests" style={{ marginTop: 14 }}>
        {[["all", "All", rows.length], ["pending", "Waiting", open.length], ["closed", "Decided", closed.length]].map(
          ([k, l, n]) => (
            <button key={k} className={"chip" + (view === k ? " on" : "")} onClick={() => setView(k)}>
              {l}
              <em>{n}</em>
            </button>
          )
        )}
      </div>

      {shown.length ? (
        <div className="areqs">
          {shown.map((r) => (
            <article className={"card areq " + r.status} key={r.id}>
              <div className="areq-h">
                <div className="areq-av">
                  {r.photo ? <img src={r.photo} alt="" /> : <span>{initials(r.name || r.email)}</span>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{r.name || r.email}</b>
                  <span className="sub mono" style={{ display: "block", fontSize: 11 }}>{r.email}</span>
                  <span className="areq-meta mono">
                    {r.role} · requested {rel(r.at)}
                  </span>
                </div>
                <span className={"bdg " + (r.status === "pending" ? "sv high" : r.status === "approved" ? "ss-resolved" : "sv critical")}>
                  {r.status === "pending" ? "Waiting" : r.status === "approved" ? "Confirmed" : "Declined"}
                </span>
              </div>
              <div className="areq-foot">
                <button className="chip on" onClick={() => setSel(r)}>Open request</button>
                <span className="mono code" style={{ fontSize: 11, color: "var(--mut)" }}>{r.code}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="⛨"
          title="No access requests"
          text="A security member who signs in with an ID card photo appears here, with a QR pass to approve."
        />
      )}

      {sel && (
        <Sheet
          k="Access request"
          title={sel.name || sel.email}
          sub={"Requested " + fmtDateTime(sel.at) + " · " + sel.email}
          z={60}
          onClose={() => setSel(null)}
        >
          <div className="arow">
            <div className="acard">
              {sel.idPhoto ? (
                <img src={sel.idPhoto} alt="ID card" />
              ) : (
                <div className="idcard-img ph" aria-hidden="true">▤</div>
              )}
              <span className="lbl" style={{ marginTop: 8 }}>ID card on file</span>
            </div>
            <div className="aqr">
              <Qr value={qrPayload(sel)} size={148} label={"Access QR for " + sel.code} />
              <b className="mono" style={{ fontSize: 14 }}>{sel.code}</b>
              <span className="sub" style={{ fontSize: 11 }}>Member's pass</span>
            </div>
          </div>

          <div className="kv">
            <div>
              <small>Role</small>
              <b>{sel.role}</b>
            </div>
            <div>
              <small>Status</small>
              <b>{sel.status === "pending" ? "Waiting" : sel.status === "approved" ? "Confirmed" : "Declined"}</b>
            </div>
          </div>

          {sel.status === "pending" ? (
            <>
              <p className="sub" style={{ fontSize: 12 }}>
                Check that the card belongs to {sel.name || sel.email}. Confirming lets this member into the responder
                portal immediately.
              </p>
              <button className="btn" style={{ marginTop: 6 }} onClick={() => decide("approved")}>
                ✓ Confirm this member
              </button>
              <button className="btn gh" style={{ marginTop: 10 }} onClick={() => decide("declined")}>
                ✕ Decline
              </button>
            </>
          ) : (
            <p className="sub" style={{ fontSize: 12 }}>
              {sel.status === "approved" ? "Confirmed" : "Declined"} by {sel.decidedBy || "control room"} ·{" "}
              {sel.decidedAt ? fmtDateTime(sel.decidedAt) : "—"}
            </p>
          )}
        </Sheet>
      )}
    </div>
  );
}
