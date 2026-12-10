import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LogOut, Menu } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/AuthContext";
import LanguageToggle from "@/components/site/LanguageToggle";
import BrandMark from "@/components/site/BrandMark";
import InstallAppButton from "@/components/site/InstallAppButton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const LINKS = [
  { href: "#how", key: "nav.how" },
  { href: "#card", key: "nav.card" },
  { href: "#privacy", key: "nav.privacy" },
  { href: "#faq", key: "nav.faq" },
  { href: "#contact", key: "nav.contact" }
];

export default function SiteHeader() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-heading text-sm font-bold tracking-tight">
              {t("brand.name")}
            </span>
            <span className="block truncate text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
              {t("brand.sub")}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="transition-colors hover:text-foreground">
              {t(link.key)}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <InstallAppButton className="hidden sm:inline-flex" />
          <div className="hidden lg:block">
            <LanguageToggle />
          </div>
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="hidden rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:inline-flex"
              >
                {t("nav.dashboard")}
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="hidden items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-muted sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t("nav.signout")}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:inline-flex"
              >
                {t("nav.signin")}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:px-4 sm:text-sm"
              >
                {t("nav.create")}
              </Link>
            </>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label={t("nav.menu")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[17rem]">
              <SheetHeader className="text-left">
                <SheetTitle className="font-heading text-base tracking-tight">
                  {t("brand.name")}
                </SheetTitle>
              </SheetHeader>

              <nav className="mt-3 space-y-1">
                {LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-muted"
                  >
                    {t(link.key)}
                  </a>
                ))}
              </nav>

              <div className="mt-4 space-y-2 border-t border-border pt-4">
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-center rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
                    >
                      {t("nav.dashboard")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-semibold"
                    >
                      <LogOut className="h-4 w-4" />
                      {t("nav.signout")}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-center rounded-full border border-border px-4 py-3 text-sm font-semibold"
                    >
                      {t("nav.signin")}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-center rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
                    >
                      {t("nav.create")}
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-border pt-4">
                <InstallAppButton className="w-full" />
                <LanguageToggle />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}