import { useEffect, useState } from "react";
import QRCode from "qrcode";

/**
 * A QR code drawn from text. Uses a white tile and a dark pattern so phone
 * cameras can read it in either theme.
 */
export default function Qr({ value, size = 200, label = "Access QR code" }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let live = true;
    setSrc("");
    QRCode.toDataURL(String(value || ""), {
      margin: 1,
      width: Math.round(size * 2),
      errorCorrectionLevel: "M",
      color: { dark: "#0b1608ff", light: "#ffffffff" },
    })
      .then((u) => live && setSrc(u))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [value, size]);

  if (!src) return <div className="qr ph" style={{ width: size, height: size }} aria-hidden="true" />;
  return <img className="qr" src={src} width={size} height={size} alt={label} />;
}
