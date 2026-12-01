import { TYPES, locationOf, rel } from "../incidents.js";

// One row in the alert log. `a` is an incident; acknowledging a row acknowledges that incident.
export default function AlertRow({ a, onDone, onOpen, compact }) {
  const seen = a.status !== "new";
  const red = a.type === "fire" || a.severity === "critical";
  const tag = (a.tag || TYPES[a.type].label).toUpperCase();
  return (
    <div className="li">
      <div className="ico" style={{ width: 34, height: 34, fontSize: 14, color: red ? "var(--red)" : "var(--acc)" }}>{TYPES[a.type].icon}</div>
      <div
        style={{ minWidth: 0, flex: 1, cursor: onOpen ? "pointer" : "default" }}
        onClick={onOpen ? () => onOpen(a.id) : undefined}
        role={onOpen ? "link" : undefined}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={onOpen ? (e) => e.key === "Enter" && onOpen(a.id) : undefined}
      >
        <span className="mono" style={{ fontSize: 9 }}>
          <i className={"tg" + (red ? " r" : "")} style={{ fontStyle: "normal" }}>{a.cam}</i>
          <i className="tg" style={{ fontStyle: "normal" }}>{a.status === "resolved" ? "RESOLVED" : seen ? "SEEN" : tag}</i>
        </span>
        <b style={{ margin: "6px 0 3px", lineHeight: 1.3 }}>{a.desc}</b>
        <span>{locationOf(a)} · {rel(a.createdAt)}</span>
      </div>
      {!compact && !seen && <button className="sq" aria-label={"Acknowledge " + a.id} onClick={() => onDone(a.id)}>✓</button>}
    </div>
  );
}
