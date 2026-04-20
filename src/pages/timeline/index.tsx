import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { BarChart3, CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { fetchMoodTimeline } from "@/lib/mindeaseService";
import { useAuthStore } from "@/stores/authStore";
import { logger } from "@/lib/logger";
import MoodCalendar from "./mood-calendar";

type TimelineEntry = Awaited<ReturnType<typeof fetchMoodTimeline>>[number];
type ViewMode = "bar" | "calendar";

const barHeightClasses = [
  "h-[12%]", "h-[20%]", "h-[30%]", "h-[40%]", "h-[50%]",
  "h-[60%]", "h-[70%]", "h-[80%]", "h-[90%]", "h-full",
];

export default function TimelineScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [selected, setSelected] = useState<TimelineEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>("bar");

  const loadTimeline = useCallback(async () => {
    if (!user?.id) return;
    try {
      setIsLoading(true);
      setError(null);
      const result = await fetchMoodTimeline(user.id);
      setEntries(result);
      setSelected(result.at(-1) ?? null);
    } catch (err) {
      logger.error("Failed to load timeline", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [t, user?.id]);

  useEffect(() => { loadTimeline(); }, [loadTimeline]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-8 lg:px-10">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-medium">{t("timeline.title")}</h1>
          <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
            {t("timeline.caption")}
          </p>
        </div>
        {/* View toggle */}
        <div className="flex rounded-btn bg-light-bg-secondary p-1 dark:bg-dark-bg-secondary">
          <button
            type="button"
            onClick={() => setView("bar")}
            className={`flex items-center gap-1.5 rounded-btn px-3 py-2 text-xs font-semibold transition-all ${
              view === "bar" ? "bg-brand text-white shadow-sm" : "text-light-text-secondary dark:text-dark-text-secondary"
            }`}
          >
            <BarChart3 size={14} />
            {t("moodCalendar.viewBar")}
          </button>
          <button
            type="button"
            onClick={() => setView("calendar")}
            className={`flex items-center gap-1.5 rounded-btn px-3 py-2 text-xs font-semibold transition-all ${
              view === "calendar" ? "bg-brand text-white shadow-sm" : "text-light-text-secondary dark:text-dark-text-secondary"
            }`}
          >
            <CalendarDays size={14} />
            {t("moodCalendar.viewCalendar")}
          </button>
        </div>
      </motion.header>

      {isLoading && (
        <Card className="mt-6">
          <p className="text-light-text-secondary dark:text-dark-text-secondary">{t("common.loading")}</p>
        </Card>
      )}

      {error && (
        <Card variant="outlined" className="mt-6 border-warning/40">
          <p className="text-warning">{error}</p>
          <Button title={t("common.retry")} onClick={loadTimeline} variant="ghost" className="mt-2 px-0" />
        </Card>
      )}

      {!isLoading && !error && entries.length === 0 && (
        <Card className="mt-6">
          <p className="text-light-text-secondary dark:text-dark-text-secondary">{t("timeline.empty")}</p>
        </Card>
      )}

      {!isLoading && !error && entries.length > 0 && view === "calendar" && (
        <Card className="mt-6">
          <MoodCalendar entries={entries} />
        </Card>
      )}

      {!isLoading && !error && entries.length > 0 && view === "bar" && (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_280px]">
          <Card className="overflow-hidden">
            <div className="flex h-72 items-end gap-2 overflow-x-auto pb-2">
              {entries.map((entry) => {
                const mood = entry.mood ?? 1;
                const isSelected = selected?.id === entry.id;
                return (
                  <button key={entry.id} type="button"
                    onClick={() => setSelected(entry)}
                    onDoubleClick={() => navigate(`/journal/${entry.id}`)}
                    className="flex min-w-10 flex-1 flex-col items-center justify-end gap-2 rounded-btn px-1 py-1 transition-colors hover:bg-light-bg-secondary dark:hover:bg-dark-bg"
                    aria-label={t("timeline.moodValue", { value: mood })}
                  >
                    <span className={`w-full rounded-t-btn transition-all ${
                      entry.drift_flag_level > 0 ? "bg-warning" : "bg-brand"
                    } ${isSelected ? "opacity-100" : "opacity-70"} ${barHeightClasses[mood - 1] ?? "h-[50%]"}`} />
                    <span className="text-[11px] text-light-text-secondary dark:text-dark-text-secondary">
                      {new Date(entry.created_at).getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card variant="elevated">
            {selected && (
              <>
                <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
                  {new Date(selected.created_at).toLocaleDateString()}
                </p>
                <p className="mt-3 text-3xl font-medium">
                  {selected.mood ?? "-"}<span className="text-base text-light-text-secondary dark:text-dark-text-secondary">/10</span>
                </p>
                <p className="mt-4 text-sm leading-6 text-light-text-secondary dark:text-dark-text-secondary">
                  {selected.drift_flag_level > 0 ? t("timeline.driftNotice") : t("timeline.stableNotice")}
                </p>
                <Button
                  title={t("tabs.journal")}
                  onClick={() => navigate(`/journal/${selected.id}`)}
                  variant="secondary"
                  className="mt-5 w-full"
                />
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
