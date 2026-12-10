import { useEffect, useRef } from "react";

export default function QrCode({ value, size = 172, className = "", color = "#000000", ecc = "M" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!value) return;
    let cancelled = false;
    (async () => {
      const QRCode = (await import("qrcode")).default;
      if (cancelled || !canvasRef.current) return;
      await QRCode.toCanvas(canvasRef.current, value, {
        width: size,
        margin: 1,
        errorCorrectionLevel: ecc,
        color: { dark: color, light: "#ffffff" }
      }).catch(() => {});
    })();
    return () => {
      cancelled = true;
    };
  }, [value, size, color, ecc]);

  return <canvas ref={canvasRef} width={size} height={size} className={className} />;
}