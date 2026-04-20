import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { BookOpenText, Home, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getExerciseTitleKey } from "@/lib/mindeaseService";
import type { CbtExerciseType } from "@/lib/constants";

interface SessionSummaryProps {
  exerciseType: CbtExerciseType;
  moodBefore: number;
  moodAfter: number;
  onAnotherSession: () => void;
}

export default function SessionSummary({
  exerciseType,
  moodBefore,
  moodAfter,
  onAnotherSession,
}: SessionSummaryProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const moodDelta = moodAfter - moodBefore;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center gap-6 py-6"
    >
      <div className="text-5xl animate-sparkle">🌟</div>

      <h2 className="text-2xl font-semibold gradient-text">
        {t("cbt.sessionSummary.title")}
      </h2>

      <Card variant="elevated" className="w-full max-w-md">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">
              {t("cbt.sessionSummary.exerciseType")}
            </p>
            <p className="mt-1 text-sm font-semibold">{t(getExerciseTitleKey(exerciseType))}</p>
          </div>
          <div>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">
              {t("cbt.sessionSummary.moodShift")}
            </p>
            <p className={`mt-1 text-sm font-semibold ${moodDelta >= 0 ? "text-success" : "text-warning"}`}>
              {moodDelta > 0 ? `+${moodDelta}` : moodDelta}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div className="flex flex-col items-center flex-1">
            <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              {t("cbt.sessionSummary.before")}
            </span>
            <span className="text-2xl font-bold mt-1">{moodBefore}</span>
          </div>
          <div className="flex-shrink-0 px-4">
            <svg width="60" height="24" viewBox="0 0 60 24" fill="none">
              <path
                d="M2 12h50m0 0l-6-6m6 6l-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={moodDelta >= 0 ? "text-success" : "text-warning"}
              />
            </svg>
          </div>
          <div className="flex flex-col items-center flex-1">
            <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              {t("cbt.sessionSummary.after")}
            </span>
            <span className="text-2xl font-bold mt-1">{moodAfter}</span>
          </div>
        </div>
      </Card>

      <p className="text-sm italic text-light-text-secondary dark:text-dark-text-secondary text-center max-w-sm">
        {t("cbt.sessionSummary.quote")}
      </p>

      <div className="w-full max-w-md space-y-2">
        <p className="text-sm font-semibold text-center text-light-text-secondary dark:text-dark-text-secondary">
          {t("cbt.sessionSummary.nextAction")}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => navigate("/journal")}
            className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg dark:hover:bg-brand/15"
          >
            <BookOpenText size={20} />
            {t("cbt.sessionSummary.journalCta")}
          </button>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg dark:hover:bg-brand/15"
          >
            <Home size={20} />
            {t("cbt.sessionSummary.dashboardCta")}
          </button>
          <button
            type="button"
            onClick={onAnotherSession}
            className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg dark:hover:bg-brand/15"
          >
            <RotateCcw size={20} />
            {t("cbt.sessionSummary.anotherCta")}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
