import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The published address, used when the app is opened inside another page (the
// editor preview, or an app's built-in browser) where no browser can install it.
const PUBLISHED_URL = "https://ubuzimaid.base44.app";
const IN_APP_BROWSER = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|LinkedInApp/i;

function detectPlatform() {
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

// Installs the app on the phone or computer with no store involved. The browser
// offers its own one-tap install once the site is served by a service worker and
// declares a web manifest, so this hands that prompt to the button. Everywhere
// else (iPhone, Safari on Mac, a nested preview, an in-app browser) it shows the
// exact steps for the device, plus the app's own link to finish the job.
export default function InstallAppButton({ className }) {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState("desktop");
  const [framed, setFramed] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [appUrl, setAppUrl] = useState(PUBLISHED_URL);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
      setOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    setInstalled(
      window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
    );
    setPlatform(detectPlatform());
    setInApp(IN_APP_BROWSER.test(navigator.userAgent || ""));
    const nested = window.self !== window.top;
    setFramed(nested);
    if (!nested) setAppUrl(window.location.origin);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!prompt) {
      setOpen(true);
      return;
    }
    prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
    setOpen(false);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (installed) return null;

  const steps =
    platform === "ios"
      ? t("install.ios")
      : platform === "android"
        ? t("install.android")
        : t("install.desktop");

  return (
    <>
      <button
        type="button"
        onClick={install}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted",
          className
        )}
      >
        <Download className="h-3.5 w-3.5" />
        {t("install.button")}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg tracking-tight">
              {t("install.title")}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("install.body")}</p>

          <p className="rounded-2xl border border-border bg-muted/50 p-4 text-sm leading-relaxed">
            {inApp ? t("install.inApp") : steps}
          </p>

          {framed && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("install.previewNote")}
            </p>
          )}

          <div className="flex flex-col gap-2">
            {prompt && (
              <button
                type="button"
                onClick={install}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Download className="h-4 w-4" />
                {t("install.now")}
              </button>
            )}

            {framed && !inApp && (
              <a
                href={appUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <ExternalLink className="h-4 w-4" />
                {t("install.openTab")}
              </a>
            )}

            <button
              type="button"
              onClick={copyLink}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t("install.copied") : t("install.copy")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}