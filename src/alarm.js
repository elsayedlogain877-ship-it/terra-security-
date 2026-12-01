import { useCallback, useEffect, useRef, useState } from "react";

// Optional custom alarm file. Drop a properly licensed sound in `public/` and set
// e.g. "/alarm.mp3". When empty the built-in fire-truck siren below is used.
export const ALARM_SOUND_URL = "";

// One full sweep of the siren (low → high → low) in seconds.
const CYCLE = 2.4;
const LOW_HZ = 480;
const HIGH_HZ = 1650;
// How far ahead the siren is scheduled, so the sweep never stutters.
const HORIZON = CYCLE;
const VOLUME = 0.6;

/**
 * One wailing siren cycle: two detuned sawtooth oscillators sweeping up and back
 * down, shaped so the tone does not click at either end.
 */
function scheduleSiren(ctx, out, at) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(VOLUME, at + 0.04);
  env.gain.setValueAtTime(VOLUME, at + CYCLE - 0.1);
  env.gain.exponentialRampToValueAtTime(0.0001, at + CYCLE);
  env.connect(out);

  [0, 9].forEach((cents) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.detune.setValueAtTime(cents, at);
    osc.frequency.setValueAtTime(LOW_HZ, at);
    osc.frequency.linearRampToValueAtTime(HIGH_HZ, at + CYCLE * 0.5);
    osc.frequency.linearRampToValueAtTime(LOW_HZ, at + CYCLE);
    osc.connect(env);
    osc.start(at);
    osc.stop(at + CYCLE + 0.02);
  });
}

// One shared AudioContext for the whole page: created/resumed inside a click it
// starts unlocked, so the siren can play as soon as an incident arrives.
let shared = null;

function getCtx() {
  if (shared) return shared;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    shared = new Ctx();
  } catch (e) {
    shared = null;
  }
  return shared;
}

/** Call from a click (e.g. the demo trigger) so audio is allowed to play. */
export async function primeAudio() {
  const ctx = getCtx();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    return ctx.state === "running";
  } catch (e) {
    return false;
  }
}

/** Play one sweep of the siren for a few seconds, without an incident. */
export async function previewAlarm(ms = 2600) {
  const ctx = getCtx();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    if (ctx.state !== "running") return false;
    const out = ctx.createGain();
    out.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 10;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    out.connect(comp);
    comp.connect(ctx.destination);
    scheduleSiren(ctx, out, ctx.currentTime + 0.05);
    setTimeout(() => {
      try {
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setValueAtTime(0.0001, ctx.currentTime);
      } catch (e) {}
      setTimeout(() => {
        try {
          comp.disconnect();
          out.disconnect();
        } catch (e) {}
      }, 400);
    }, ms);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Loud repeating alarm siren with an explicit user gesture (`enable`) because
 * browsers block audio before the first interaction. Everything is best-effort:
 * playback failures are reported through `error`, never thrown.
 */
export function useAlarm({ active, src = ALARM_SOUND_URL }) {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  const ctxRef = useRef(null);
  const outRef = useRef(null);
  const elRef = useRef(null);
  const timerRef = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const clearTimers = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopTone = useCallback(() => {
    clearTimers();
    const out = outRef.current;
    outRef.current = null;
    if (out && ctxRef.current) {
      try {
        // Silence anything already scheduled, so Stop is instant.
        out.gain.cancelScheduledValues(ctxRef.current.currentTime);
        out.gain.setValueAtTime(0.0001, ctxRef.current.currentTime);
      } catch (e) {}
    }
    if (elRef.current) {
      try {
        elRef.current.pause();
        elRef.current.currentTime = 0;
      } catch (e) {}
      elRef.current = null;
    }
  }, []);

  const startTone = useCallback((ctx) => {
    clearTimers();
    // Master chain: gentle compression keeps the siren loud without clipping.
    const out = ctx.createGain();
    out.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 10;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    out.connect(comp);
    comp.connect(ctx.destination);
    outRef.current = out;

    let next = ctx.currentTime + 0.05;
    const tick = () => {
      if (!activeRef.current) return clearTimers();
      // Recover if the tab was throttled while in the background.
      if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
      while (next < ctx.currentTime + HORIZON) {
        scheduleSiren(ctx, out, next);
        next += CYCLE;
      }
    };
    tick();
    timerRef.current = setInterval(tick, 400);
  }, []);

  const start = useCallback(async () => {
    if (src) {
      try {
        const el = new Audio(src);
        el.loop = true;
        el.volume = 1;
        el.preload = "auto";
        await el.play();
        elRef.current = el;
        return true;
      } catch (e) {
        setError("The custom alarm file could not be played. Using the built-in siren instead.");
      }
    }
    try {
      const ctx = ctxRef.current || getCtx();
      if (!ctx) {
        setError("This browser does not support alarm audio. Use the visual alarm instead.");
        return false;
      }
      ctxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      if (ctx.state !== "running") {
        setError("Sound is blocked until you press Enable alarm sound.");
        return false;
      }
      setError("");
      startTone(ctx);
      return true;
    } catch (e) {
      setError("Sound is blocked until you press Enable alarm sound.");
      return false;
    }
  }, [src, startTone]);

  /** Must be called from a click/tap to satisfy browser autoplay rules. */
  const enable = useCallback(async () => {
    const ok = await start();
    setArmed(ok);
    return ok;
  }, [start]);

  useEffect(() => {
    if (active) start().then(setArmed);
    else {
      stopTone();
      setArmed(false);
    }
    return () => {
      if (!active) stopTone();
    };
  }, [active, start, stopTone]);

  // The AudioContext is shared for the page, so it is only silenced, never closed.
  useEffect(() => () => stopTone(), [stopTone]);

  return { armed, error, enable };
}
