import { useEffect, useRef, useState } from "react";

const DURATION = 3000; // ms for the loading bar to reach 100%
const HOLD = 250; // ms to hold at 100% before leaving
const LEAVE = 550; // fade-out time (keep in sync with .splash.leave in styles.css)

// 60 ticks around the lens; the 4 cardinal ones are longer.
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2;
  const long = i % 15 === 0;
  const r1 = 56;
  const r2 = long ? 63 : 60;
  return {
    i,
    x1: 70 + Math.sin(a) * r1,
    y1: 70 - Math.cos(a) * r1,
    x2: 70 + Math.sin(a) * r2,
    y2: 70 - Math.cos(a) * r2,
    long,
  };
});

// Inner mark: a radar scope — fixed range rings plus one sweeping arm and a blip.

export default function Splash({ onDone }) {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    setPct(100);
    setLeaving(true);
    setTimeout(onDone, LEAVE);
  };

  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduce ? 900 : DURATION;
    const t0 = performance.now();
    let raf;
    let hold;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / total);
      // ease-in-out so the bar feels like it is really "linking"
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setPct(Math.round(e * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else hold = setTimeout(finish, HOLD);
    };
    raf = requestAnimationFrame(tick);

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") finish();
    };
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hold);
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={"splash" + (leaving ? " leave" : "")}
      onClick={finish}
      role="button"
      tabIndex={0}
      aria-label="Loading Terra Security. Tap to skip."
    >
      <div className="splash-grid" />
      <div className="splash-glow" />
      <div className="splash-scan" />

      <div className="splash-center">
        <svg className="splash-lens" viewBox="0 0 140 140" aria-hidden="true">
          <g className="splash-ticks">
            {TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="currentColor"
                strokeWidth={t.long ? 1.6 : 1}
                strokeLinecap="round"
                opacity={t.long ? 0.7 : 0.35}
              />
            ))}
          </g>
          <circle cx="70" cy="70" r="44" fill="rgba(200,245,90,.05)" stroke="#c8f55a" strokeWidth="3" />
          <g stroke="#c8f55a" fill="none">
            <circle cx="70" cy="70" r="30" strokeWidth="1" opacity=".2" />
            <circle cx="70" cy="70" r="16" strokeWidth="1" opacity=".2" />
            <line x1="70" y1="26" x2="70" y2="114" strokeWidth=".8" opacity=".12" />
            <line x1="26" y1="70" x2="114" y2="70" strokeWidth=".8" opacity=".12" />
          </g>
          <g className="splash-radar">
            <path d="M70 70 L70 30 A40 40 0 0 1 98 42 Z" fill="#c8f55a" opacity=".15" stroke="none" />
            <line x1="70" y1="70" x2="70" y2="30" stroke="#c8f55a" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <circle className="splash-blip" cx="86" cy="52" r="3.2" fill="#c8f55a" />
          <circle cx="70" cy="70" r="3.2" fill="#c8f55a" />
        </svg>

        <div className="splash-word">terra</div>
        <div className="splash-sec">SECURITY</div>
      </div>

      <div className="splash-foot">
        <div className="splash-row">
          <span>LINKING CAMERAS</span>
          <span className="splash-pct">{pct}%</span>
        </div>
        <div className="splash-bar"><i style={{ width: pct + "%" }} /></div>
        <div className="splash-skip">TAP ANYWHERE TO SKIP</div>
      </div>
    </div>
  );
}
