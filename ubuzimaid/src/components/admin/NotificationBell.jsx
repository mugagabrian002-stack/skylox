import { useEffect, useRef, useState } from "react";
import { Bell, BellRing, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { listNotifications, markNotificationsRead } from "@/lib/notifications-server-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const PREF_KEY = "ubuzima-notification-prefs";
const DEFAULT_PREFS = { sound: true, quiet: false };

function readPrefs() {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

function beep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.05;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.16);
    setTimeout(() => ctx.close().catch(() => {}), 400);
  } catch {
    /* playback is best effort and never required */
  }
}

// Notices for the person they were addressed to. Sound is opt-in, respects a
// quiet-hours switch, and only plays while the app is open.
export default function NotificationBell({ className }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const lastUnread = useRef(0);

  const load = async () => {
    const result = await listNotifications();
    if (result.status !== "ok") return;
    setItems(result.notifications);
    setUnread(result.unread);
  };

  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const result = await listNotifications();
        if (cancelled || result.status !== "ok") return;
        setItems(result.notifications);
        setUnread(result.unread);
        if (result.unread > lastUnread.current && lastUnread.current >= 0) {
          if (prefs.sound && !prefs.quiet) beep();
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try {
              new Notification(t("notif.title"), {
                body: result.notifications[0]?.fullName || t("notif.subtitle")
              });
            } catch {
              /* the in-app badge is the fallback */
            }
          }
        }
        lastUnread.current = result.unread;
      } catch {
        /* offline: the badge simply stays as it was */
      }
    };
    tick();
    const timer = setInterval(tick, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user?.id, prefs.sound, prefs.quiet]);

  if (!user) return null;

  const savePrefs = (next) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const markRead = async () => {
    setUnread(0);
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    await markNotificationsRead().catch(() => {});
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("notif.title")}
        className={cn(
          "relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted",
          className
        )}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.58rem] font-bold text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg tracking-tight">{t("notif.title")}</DialogTitle>
          </DialogHeader>
          <p className="-mt-1 text-sm leading-relaxed text-muted-foreground">{t("notif.subtitle")}</p>

          <div className="space-y-2 rounded-2xl border border-border p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-medium">
                {prefs.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                Sound
              </span>
              <Switch
                checked={prefs.sound}
                onCheckedChange={(value) => {
                  const next = { ...prefs, sound: value };
                  savePrefs(next);
                  if (value) beep();
                }}
                aria-label="Notification sound"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">Quiet hours</span>
              <Switch
                checked={prefs.quiet}
                onCheckedChange={(value) => savePrefs({ ...prefs, quiet: value })}
                aria-label="Quiet hours"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (typeof Notification === "undefined") return;
                await Notification.requestPermission().catch(() => {});
                beep();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-muted"
            >
              <BellRing className="h-3.5 w-3.5" />
              Enable browser alerts
            </button>
            <p className="text-[0.68rem] leading-relaxed text-muted-foreground">
              Sound plays only while this app is open. Your browser decides whether system alerts are
              allowed.
            </p>
          </div>

          {items.length === 0 ? (
            <p className="rounded-2xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              {t("notif.empty")}
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-auto pr-1">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    "rounded-2xl border px-3.5 py-3",
                    item.read ? "border-border" : "border-primary/30 bg-accent/60"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide",
                        item.kind === "break_glass"
                          ? "bg-destructive/10 text-destructive"
                          : item.kind === "facility_admin_joined"
                            ? "bg-secondary/40 text-secondary-foreground"
                            : "bg-primary/10 text-primary"
                      )}
                    >
                      {item.kind === "break_glass"
                        ? "Emergency access"
                        : item.kind === "facility_admin_joined"
                          ? t("notif.admin")
                          : t("notif.clinician")}
                    </span>
                    <p className="truncate text-sm font-semibold">{item.fullName || item.email}</p>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {item.roleTitle ? `${t(`role.${item.roleTitle}`)} · ` : ""}
                    {item.facility}
                    {item.verificationStatus ? ` · ${item.verificationStatus}` : ""}
                  </p>
                  {item.detail ? (
                    <p className="mt-1 line-clamp-2 text-[0.7rem] text-muted-foreground">{item.detail}</p>
                  ) : null}
                  <p className="truncate text-[0.68rem] text-muted-foreground">
                    {item.email}
                    {item.createdAt ? ` · ${formatDateTime(item.createdAt)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {unread > 0 && (
            <button
              type="button"
              onClick={async () => {
                setUnread(0);
                lastUnread.current = 0;
                setItems((current) => current.map((item) => ({ ...item, read: true })));
                await markNotificationsRead().catch(() => {});
              }}
              className="inline-flex w-full items-center justify-center rounded-full border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
            >
              {t("notif.markRead")}
            </button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}