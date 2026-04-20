import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

interface MoodEntry {
  id: string;
  created_at: string;
  mood: number | null;
  drift_flag_level: number;
}

interface MoodCalendarProps {
  entries: MoodEntry[];
}

function moodToCellClass(mood: number | null): string {
  if (mood === null) return "bg-light-bg-secondary/50 dark:bg-dark-bg/50";
  if (mood <= 2) return "mood-cell-1 opacity-80";
  if (mood <= 4) return "mood-cell-2 opacity-80";
  if (mood <= 6) return "mood-cell-3 opacity-80";
  if (mood <= 8) return "mood-cell-4 opacity-80";
  return "mood-cell-5 opacity-80";
}

export default function MoodCalendar({ entries }: MoodCalendarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Build a map: date string → entry
  const dateMap = useMemo(() => {
    const map = new Map<string, MoodEntry>();
    for (const entry of entries) {
      const day = new Date(entry.created_at).toISOString().split("T")[0];
      // Keep latest entry per day
      if (!map.has(day)) map.set(day, entry);
    }
    return map;
  }, [entries]);

  // Generate last 91 days (13 weeks)
  const { weeks, monthLabels } = useMemo(() => {
    const days: { date: Date; dateStr: string; entry: MoodEntry | undefined }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 90; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      days.push({ date: d, dateStr, entry: dateMap.get(dateStr) });
    }

    // Pad start to align with weekday (start on Sunday)
    const firstDow = days[0].date.getDay();
    const padded = Array.from({ length: firstDow }, () => null);

    // Group into weeks
    const allCells = [...padded, ...days];
    const wks: (typeof days[number] | null)[][] = [];
    for (let i = 0; i < allCells.length; i += 7) {
      wks.push(allCells.slice(i, i + 7));
    }

    // Month labels
    const labels: { label: string; col: number }[] = [];
    let lastMonth = -1;
    allCells.forEach((cell, idx) => {
      if (!cell) return;
      const m = cell.date.getMonth();
      if (m !== lastMonth) {
        lastMonth = m;
        labels.push({
          label: cell.date.toLocaleDateString(undefined, { month: "short" }),
          col: Math.floor(idx / 7),
        });
      }
    });

    return { weeks: wks, monthLabels: labels };
  }, [dateMap]);

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-x-auto"
    >
      {/* Month labels */}
      <div className="flex mb-1 pl-7">
        {weeks.map((_, wi) => {
          const ml = monthLabels.find((l) => l.col === wi);
          return (
            <div key={wi} className="w-[18px] mx-[2px] text-[10px] text-light-text-secondary dark:text-dark-text-secondary">
              {ml?.label ?? ""}
            </div>
          );
        })}
      </div>

      <div className="flex">
        {/* Day-of-week labels */}
        <div className="flex flex-col mr-1.5">
          {dayLabels.map((label, i) => (
            <div
              key={i}
              className="h-[18px] my-[2px] flex items-center text-[10px] text-light-text-secondary dark:text-dark-text-secondary"
            >
              {i % 2 === 1 ? label : ""}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="flex">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col">
              {Array.from({ length: 7 }, (_, di) => {
                const cell = week[di] ?? null;
                if (!cell) {
                  return <div key={di} className="w-[18px] h-[18px] m-[2px]" />;
                }

                const mood = cell.entry?.mood ?? null;
                const hasEntry = !!cell.entry;

                return (
                  <div key={di} className="relative group">
                    <button
                      type="button"
                      onClick={() => {
                        if (cell.entry) navigate(`/journal/${cell.entry.id}`);
                      }}
                      className={`w-[18px] h-[18px] m-[2px] rounded-[3px] transition-all ${moodToCellClass(mood)} ${
                        hasEntry ? "cursor-pointer hover:ring-2 hover:ring-brand/40 hover:scale-125" : "cursor-default"
                      }`}
                      disabled={!hasEntry}
                      aria-label={`${cell.dateStr}: ${mood !== null ? `mood ${mood}` : t("moodCalendar.noData")}`}
                    />
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                      <div className="rounded-btn bg-dark-bg dark:bg-light-card px-3 py-1.5 text-xs text-dark-text dark:text-light-text shadow-lg whitespace-nowrap">
                        <p className="font-medium">{new Date(cell.dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                        {mood !== null ? (
                          <p>Mood: {mood}/10</p>
                        ) : (
                          <p className="opacity-70">{t("moodCalendar.noData")}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-3 text-xs text-light-text-secondary dark:text-dark-text-secondary">
        <span>Low</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((level) => (
            <div key={level} className={`w-3 h-3 rounded-[2px] mood-cell-${level} opacity-80`} />
          ))}
        </div>
        <span>High</span>
      </div>
    </motion.div>
  );
}
