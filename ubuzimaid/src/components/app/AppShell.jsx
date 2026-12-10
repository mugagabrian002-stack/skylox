import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  BadgeCheck,
  Building2,
  HeartPulse,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  ScanLine,
  ShieldCheck,
  UserRound
} from "lucide-react";
import { isNationalAdmin, isSuperAdmin } from "@/lib/super-admin";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import LanguageToggle from "@/components/site/LanguageToggle";
import BrandMark from "@/components/site/BrandMark";
import DatabaseNotice from "@/components/app/DatabaseNotice";
import NotificationBell from "@/components/admin/NotificationBell";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getMyFacilityAdmin } from "@/lib/facility-admin-server-fns";
import { cn } from "@/lib/utils";

const PRIMARY = [
  { to: "/dashboard", key: "nav.dashboard", Icon: LayoutDashboard },
  { to: "/record", key: "nav.record", Icon: HeartPulse },
  { to: "/access", key: "nav.access", Icon: History },
  { to: "/lookup", key: "nav.lookup", Icon: ScanLine }
];

const CLINICIAN_NAV = { to: "/clinician", key: "nav.clinician", Icon: BadgeCheck };
const FACILITY_NAV = { to: "/facility", key: "nav.facility", Icon: Building2 };
const ADMIN_NAV = { to: "/admin", key: "nav.admin", Icon: ShieldCheck };
const RECOVERY_NAV = { to: "/recovery", key: "nav.recovery", Icon: KeyRound };

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  const [isFacilityAdmin, setIsFacilityAdmin] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getMyFacilityAdmin()
      .then((result) => {
        if (!cancelled) setIsFacilityAdmin(Boolean(result));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const secondary = [
    CLINICIAN_NAV,
    ...(isFacilityAdmin || isNationalAdmin(user) ? [FACILITY_NAV] : []),
    ...(isNationalAdmin(user) ? [ADMIN_NAV] : []),
    ...(isSuperAdmin(user) ? [RECOVERY_NAV] : [])
  ];
  const items = [...PRIMARY, ...secondary];

  const isActive = (to) => location.pathname === to || location.pathname.startsWith(`${to}/`);
  const secondaryActive = secondary.some((item) => isActive(item.to));
  const initials = (user?.full_name || user?.email || "?").slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[15.5rem] flex-col border-r border-border bg-card text-foreground lg:flex">
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="leading-tight">
              <span className="block font-heading text-sm font-bold tracking-tight text-foreground">
                {t("brand.name")}
              </span>
              <span className="block text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
                {t("brand.sub")}
              </span>
            </span>
          </Link>
          <NotificationBell />
        </div>

        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <LanguageToggle />
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.7rem] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t("nav.signout")}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto border-t border-border px-3 py-3">
          {items.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
                )}
              >
                <item.Icon className="h-4 w-4 shrink-0" />
                {t(item.key)}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-muted"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-foreground">
                {user?.full_name || user?.email}
              </span>
              <span className="block truncate text-[0.65rem] text-muted-foreground">
                {user?.email}
              </span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[15.5rem]">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <Link to="/dashboard" className="flex items-center gap-2">
            <BrandMark className="h-8 w-8 rounded-lg" />
            <span className="font-heading text-sm font-bold tracking-tight">{t("brand.name")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <LanguageToggle />
            <Link
              to="/profile"
              aria-label={t("nav.profile")}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[0.7rem] font-semibold text-primary-foreground"
            >
              {initials}
            </Link>
          </div>
        </header>

        <DatabaseNotice />

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-10 lg:pb-14 lg:pt-10">
          {children}
        </main>
      </div>

      <nav
        aria-label={t("nav.menu")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {PRIMARY.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative flex min-h-[3.4rem] flex-col items-center justify-center gap-1 px-1 py-2 text-[0.62rem] font-semibold transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                {active && (
                  <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary" />
                )}
                <item.Icon className="h-[1.15rem] w-[1.15rem]" />
                <span className="max-w-full truncate">{t(item.key)}</span>
              </Link>
            );
          })}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={cn(
                  "relative flex min-h-[3.4rem] flex-col items-center justify-center gap-1 px-1 py-2 text-[0.62rem] font-semibold transition-colors",
                  secondaryActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                {secondaryActive && (
                  <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary" />
                )}
                <MoreHorizontal className="h-[1.15rem] w-[1.15rem]" />
                <span>{t("nav.more")}</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl pb-8">
              <SheetHeader className="text-left">
                <SheetTitle className="font-heading text-base tracking-tight">
                  {t("brand.name")}
                </SheetTitle>
              </SheetHeader>

              <div className="mt-2 space-y-1">
                {secondary.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                        active ? "bg-accent text-primary" : "hover:bg-muted"
                      )}
                    >
                      <item.Icon className="h-4 w-4" />
                      {t(item.key)}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                <LanguageToggle />
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t("nav.signout")}
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}