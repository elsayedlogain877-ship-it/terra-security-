import { age, stat } from "../data.js";

// A still frame from a camera. Every camera in this prototype is a static snapshot, never a live stream.
export default function Frame({ c, big, cap }) {
  const s = stat(c);
  return (
    <div className={"frm" + (big ? " lg" : "") + (s === "off" ? " offl" : "")}>
      <span className="tag">{c.id}</span>
      <span className={"st " + s}>{s === "off" ? "NO SIGNAL" : s === "stale" ? "● STALE" : "● FRESH"}</span>
      {s !== "off" && (
        <>
          <i className="fg" />
          {c.id < "CAM-04" && <i className="fg b" />}
        </>
      )}
      {s === "off" && <span className="old">▭ NO FRAME RECEIVED</span>}
      <span className="kind">{s === "off" ? "OFFLINE" : "STILL · NOT LIVE"}</span>
      {cap && (
        <div className="cap">
          {c.name}
          <small>{c.age == null ? "No frame available" : "Captured " + age(c.age)}</small>
        </div>
      )}
      {s === "fresh" && cap && <i className="pb" style={{ width: Math.max(10, 100 - c.age / 1.5) + "%" }} />}
    </div>
  );
}
