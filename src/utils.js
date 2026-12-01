import { useState, useRef, useEffect } from "react";

// Thin localStorage wrapper that never throws.
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

// Prototype-only password hashing (NOT real authentication).
export const hash = async (s) => {
  try {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("terra:" + s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return "p:" + btoa(unescape(encodeURIComponent(s)));
  }
};

export const first = (u) => u.name.split(" ")[0];

// Reads an image file, center-crops to a square and returns a 256px JPEG data URL.
export const readPhoto = (file) =>
  new Promise((res, rej) => {
    if (!file || !file.type.startsWith("image/")) return rej(new Error("Choose an image file."));
    const r = new FileReader();
    r.onerror = () => rej(new Error("Could not read the image."));
    r.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error("Could not read the image."));
      im.onload = () => {
        const S = 256;
        const c = document.createElement("canvas");
        c.width = c.height = S;
        const m = Math.min(im.width, im.height);
        c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
        res(c.toDataURL("image/jpeg", 0.85));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });

// Reads an image file and returns a JPEG data URL scaled down to at most `max` px on the longest side.
export const readImage = (file, max = 960) =>
  new Promise((res, rej) => {
    if (!file || !file.type.startsWith("image/")) return rej(new Error("Choose an image file."));
    if (file.size > 12 * 1024 * 1024) return rej(new Error("Image is too large (12 MB max)."));
    const r = new FileReader();
    r.onerror = () => rej(new Error("Could not read the image."));
    r.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error("Could not read the image."));
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.82));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });

// Triggers a browser download of text content. Returns false if the browser blocked it.
export const downloadText = (name, text, type = "text/csv;charset=utf-8") => {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (e) {
    return false;
  }
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return false;
  }
};

// Short fake-loading helper for Refresh buttons: re-reads local data after a brief delay.
export function useRefresh(ms = 650) {
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(() => Date.now());
  const t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  const run = (done) => {
    if (busy) return;
    setBusy(true);
    t.current = setTimeout(() => {
      setBusy(false);
      setAt(Date.now());
      if (done) done();
    }, ms);
  };
  return [busy, run, at];
}
