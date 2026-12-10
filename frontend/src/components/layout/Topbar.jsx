import { Globe, LogOut, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";

export function Topbar({ title, onOpenMobileNav }) {
  const { user, logout } = useAuth();
  const { language, setLanguage, languages, locale, t } = useLanguage();
  const today = new Date().toLocaleDateString(locale, { weekday: "long", month: "short", day: "numeric" });

  return (
    <header className="flex items-center justify-between border-b border-border bg-surface px-4 sm:px-6 lg:px-8 py-4 lg:py-5 gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-ink hover:bg-bg"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-xl font-bold text-ink truncate">{title}</h1>
          <p className="text-xs sm:text-sm text-muted truncate">{today}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Language Switcher: English / Hindi / Punjabi */}
        <div
          className="flex items-center rounded-lg border border-border bg-bg p-0.5"
          role="group"
          aria-label={t("common.language")}
        >
          <Globe size={13} className="mx-1.5 hidden sm:block text-muted" />
          {languages.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                title={lang.label}
                aria-pressed={active}
                className={`rounded-md px-2 py-1 font-body text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                <span className="sm:hidden">{lang.shortLabel}</span>
                <span className="hidden sm:inline">{lang.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-right hidden md:block">
          <p className="font-body text-sm font-semibold text-ink">
            {user?.patientProfile?.fullName || user?.doctorProfile?.fullName || user?.email}
          </p>
          <p className="text-xs text-muted">{t(`role.${user?.role}`, user?.role)}</p>
        </div>
        <button
          onClick={logout}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-bg hover:text-critical"
          aria-label={t("common.logout")}
          title={t("common.logout")}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
