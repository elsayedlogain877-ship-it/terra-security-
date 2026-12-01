import { useEffect, useState } from "react";
import { TYPES, camOf, locationOf, fmtDateTime } from "../incidents.js";
import { useAlarm } from "../alarm.js";

/**
 * Prominent repeating alarm for a new critical incident.
 * Sound is best-effort: browsers block audio until the user taps "Enable alarm sound",
 * and nothing can play while the app/tab is closed.
 */
export default function AlarmNotification({ inc, soundOn, onToggleSound, onStop, onAck, onView }) {
  const [flash, setFlash] = useState(true);
  const { armed, error, enable } = useAlarm({ active: !!inc && soundOn });

  useEffect(() => {
    const t = setInterval(() => setFlash((v) => !v), 800);
    return () => clearInterval(t);
  }, []);

  if (!inc) return null;

  const c = camOf(inc);
  const place = (c ? c.name : inc.cam) + " · " + locationOf(inc);

  return (
    <section className="alarm" role="alertdialog" aria-live="assertive" aria-label={"Critical incident " + inc.id}>
      <div className="alarm-h">
        <span className="alarm-tag" style={{ opacity: flash ? 1 : 0.45 }}>
          ● CRITICAL ALARM
        </span>
        <button className="alarm-x" aria-label="Stop alarm" onClick={onStop}>
          ✕
        </button>
      </div>

      <b className="alarm-title">
        {TYPES[inc.type].label} · {inc.id}
      </b>
      <p className="alarm-desc">{inc.desc}</p>

      <div className="alarm-meta">
        <span>
          Camera<b>{c ? c.name : "Unknown"} · {inc.cam}</b>
        </span>
        <span>
          Location<b>{locationOf(inc)}</b>
        </span>
        <span>
          Time<b>{fmtDateTime(inc.createdAt)}</b>
        </span>
      </div>

      <p className="alarm-sub">
        {place} · severity {inc.severity}
      </p>

      {error && <p className="alarm-err" role="status">{error}</p>}
      {!soundOn && (
        <p className="alarm-err" role="status">
          Sound is off in your alarm preferences. Press “🔊 Sound on” to hear the siren.
        </p>
      )}
      {!armed && (
        <button className="btn alarm-enable" onClick={enable}>
          🔊 Enable alarm sound
        </button>
      )}

      <div className="alarm-acts">
        <button className="btn alarm-stop" onClick={onStop}>
          ■ Stop alarm
        </button>
        <button className="btn alarm-ack" onClick={() => onAck(inc)}>
          ✓ Acknowledge alert
        </button>
      </div>
      <div className="alarm-acts">
        <button className="btn alarm-view" onClick={() => onView(inc.id)}>
          View incident
        </button>
        <button className="btn alarm-mute" onClick={onToggleSound} aria-pressed={soundOn}>
          {soundOn ? "🔇 Mute sound" : "🔊 Sound on"}
        </button>
      </div>
      <p className="alarm-note">
        Repeats while this critical alert is open. Sound cannot play when the app or browser tab is closed.
      </p>
    </section>
  );
}
