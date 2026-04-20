import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, BookOpenText, Brain, Headphones, Home, Lightbulb, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";

const navItems = [
  { to: "/dashboard", key: "home", icon: Home },
  { to: "/journal", key: "journal", icon: BookOpenText },
  { to: "/timeline", key: "timeline", icon: BarChart3 },
  { to: "/insights", key: "insights", icon: Lightbulb },
  { to: "/cbt", key: "cbt", icon: Brain },
  { to: "/meditation", key: "meditation", icon: Headphones },
  { to: "/settings", key: "settings", icon: Settings },
] as const;

export function AppShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen bg-light-bg text-light-text dark:bg-dark-bg dark:text-dark-text lg:flex">
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:border-r lg:border-light-text-secondary/15 lg:bg-gradient-to-b lg:from-light-card lg:to-light-bg-secondary lg:px-5 lg:py-6 dark:lg:border-dark-text-secondary/20 dark:lg:from-dark-card dark:lg:to-dark-bg-secondary">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-3 rounded-btn px-2 py-2 text-left transition-colors hover:bg-brand/8"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-card bg-brand/15 text-xl text-brand font-semibold">
            M
          </span>
          <div>
            <p className="text-lg font-semibold tracking-tight">MindEase</p>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              {t("splash.tagline")}
            </p>
          </div>
        </button>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-btn px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-brand/15 text-brand shadow-sm"
                      : "text-light-text-secondary hover:bg-light-bg-secondary/80 hover:text-light-text dark:text-dark-text-secondary dark:hover:bg-dark-bg dark:hover:text-dark-text"
                  }`
                }
              >
                <Icon size={18} />
                <span>{t(`tabs.${item.key}`, { defaultValue: item.key })}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="rounded-card border border-light-text-secondary/15 bg-light-card/75 p-4 dark:border-dark-text-secondary/30 dark:bg-dark-bg/55">
          <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
            {t("settings.alias")}
          </p>
          <p className="mt-1 text-sm font-medium">{user?.alias}</p>
        </div>
      </aside>

      <main className="min-h-screen flex-1 pb-20 lg:pb-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-light-text-secondary/15 bg-light-bg/85 px-5 py-3 backdrop-blur-xl lg:hidden dark:border-dark-text-secondary/15 dark:bg-dark-bg/80">
          <button type="button" onClick={() => navigate("/dashboard")} className="text-base font-medium">
            MindEase
          </button>
          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="rounded-full border border-light-text-secondary/20 bg-light-card/90 px-3 py-1.5 text-sm text-light-text-secondary dark:border-dark-text-secondary/25 dark:bg-dark-card dark:text-dark-text-secondary"
          >
            {user?.alias}
          </button>
        </header>
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-6 border-t border-light-text-secondary/15 bg-light-card/90 px-2 py-2 backdrop-blur-xl md:hidden dark:border-dark-text-secondary/20 dark:bg-dark-card/90">
        {navItems
          .filter((item) => item.key !== "timeline")
          .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 rounded-btn px-1 py-2 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "bg-brand/12 text-brand"
                      : "text-light-text-secondary dark:text-dark-text-secondary"
                  }`
                }
              >
                <Icon size={19} />
                <span>{t(`tabs.${item.key}`)}</span>
              </NavLink>
            );
          })}
      </nav>
    </div>
  );
}
