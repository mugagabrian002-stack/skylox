import { useEffect, useRef, useState } from "react";
import { CameraOff, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// The scanner owns the camera lifecycle. It starts the moment it is shown, stops
// the instant it unmounts (leaving the scan view, switching to manual entry or a
// successful read), and explains a blocked or missing camera rather than failing
// silently. It never decides access: the scanned text goes to the server.
export default function QrScanner({ onResult }) {
  const { t } = useI18n();
  const videoRef = useRef(null);
  const [state, setState] = useState("starting");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let stream = null;
    let frame = null;

    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return undefined;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      if (stream) stream.getTracks().forEach((track) => track.stop());
      stream = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    (async () => {
      try {
        const jsQR = (await import("jsqr")).default;
        // The browser's own permission prompt does the asking; nothing here
        // tries to work around a refusal.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false
        });
        if (cancelled) {
          stop();
          return;
        }
        const video = videoRef.current;
        if (!video) {
          stop();
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setState("live");

        const tick = () => {
          if (cancelled) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(image.data, image.width, image.height);
            if (code?.data) {
              // A code is read once: the camera stops before the lookup starts.
              stop();
              onResult(code.data);
              return;
            }
          }
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      } catch (error) {
        if (cancelled) return;
        stop();
        const name = error?.name ?? "";
        setState(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    })();

    return () => {
      cancelled = true;
      stop();
    };
  }, [attempt, onResult]);

  if (state === "denied" || state === "unavailable" || state === "unsupported") {
    const message =
      state === "denied"
        ? t("camera.denied")
        : state === "unsupported"
          ? t("camera.unsupported")
          : t("camera.unavailable");

    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/40 px-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-muted-foreground">
          <CameraOff className="h-5 w-5" />
        </span>
        <p className="max-w-[17rem] text-sm leading-relaxed text-muted-foreground">{message}</p>
        {state !== "unsupported" && (
          <button
            type="button"
            onClick={() => {
              setState("starting");
              setAttempt((value) => value + 1);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" />
            {t("camera.retry")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-foreground/90">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label={t("lookup.scanning")}
        className="aspect-square w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-48 w-48 rounded-2xl border-2 border-primary-foreground/70" />
      </div>
      {state === "starting" && (
        <div className="absolute inset-0 flex items-center justify-center bg-ink/70">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-foreground">
            {t("camera.starting")}
          </p>
        </div>
      )}
    </div>
  );
}