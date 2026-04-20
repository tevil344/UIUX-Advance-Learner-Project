import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowLeft, Activity, Brain, ListChecks, Wind, Star, Zap } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { getExerciseOptions, getExerciseTitleKey, fetchCbtSessions, fetchLatestInsight } from "@/lib/mindeaseService";
import type { CbtExerciseType } from "@/lib/constants";
import { useAuthStore } from "@/stores/authStore";

const exerciseIcons: Record<CbtExerciseType, typeof ListChecks> = {
  thought_record: ListChecks,
  cognitive_reframing: Brain,
  behavioural_activation: Activity,
  breathing_478: Wind,
};

const descriptionKeys: Record<CbtExerciseType, string> = {
  thought_record: "cbt.exerciseDescriptions.thoughtRecord",
  cognitive_reframing: "cbt.exerciseDescriptions.cognitiveReframing",
  behavioural_activation: "cbt.exerciseDescriptions.behaviouralActivation",
  breathing_478: "cbt.exerciseDescriptions.breathing",
};

const durationLabelKeys: Record<CbtExerciseType, string> = {
  thought_record: "cbt.duration.thoughtRecord",
  cognitive_reframing: "cbt.duration.cognitiveReframing",
  behavioural_activation: "cbt.duration.behaviouralActivation",
  breathing_478: "cbt.duration.breathing",
};

// Which exercises map to which clusters
const clusterRecommendations: Record<string, CbtExerciseType> = {
  overwhelm: "breathing_478",
  fear: "breathing_478",
  self_criticism: "cognitive_reframing",
  isolation: "behavioural_activation",
  grief: "thought_record",
};

export default function CbtExercisesScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [completedCounts, setCompletedCounts] = useState<Record<string, number>>({});
  const [recommended, setRecommended] = useState<CbtExerciseType | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [sessions, insight] = await Promise.all([
        fetchCbtSessions(user.id),
        fetchLatestInsight(user.id),
      ]);
      // Count per exercise type
      const counts: Record<string, number> = {};
      for (const s of sessions) {
        counts[s.exercise_type] = (counts[s.exercise_type] ?? 0) + 1;
      }
      setCompletedCounts(counts);
      // Set recommendation based on dominant cluster
      const cluster = insight?.dominant_cluster;
      if (cluster && cluster in clusterRecommendations) {
        setRecommended(clusterRecommendations[cluster]);
      }
    } catch {
      // Silently fail — badges are optional
    }
  }, [user?.id]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <div className="mx-auto min-h-screen w-full max-w-4xl px-5 py-8 lg:px-10">
      <Link to="/cbt" className="mb-5 flex items-center gap-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
        <ArrowLeft size={18} />
        {t("common.back")}
      </Link>
      <h1 className="text-[26px] font-semibold tracking-tight">{t("cbt.exercises")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-light-text-secondary dark:text-dark-text-secondary">
        {t("cbt.exercisesSubtitle")}
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {getExerciseOptions().map((exercise, i) => {
          const Icon = exerciseIcons[exercise];
          const count = completedCounts[exercise] ?? 0;
          const isRecommended = exercise === recommended;

          return (
            <motion.div
              key={exercise}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Card variant="elevated" className={`relative overflow-hidden ${isRecommended ? "ring-2 ring-brand/30" : ""}`}>
                {/* Recommended badge */}
                {isRecommended && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-brand/15 px-2.5 py-1 text-[10px] font-semibold text-brand uppercase tracking-wider">
                    <Zap size={11} />
                    {t("cbt.recommended")}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full bg-brand/12 px-3 py-1 text-xs font-semibold text-brand">
                    {t(durationLabelKeys[exercise], {
                      defaultValue: exercise === "breathing_478" ? "2-4 min" : "5-10 min",
                    })}
                  </div>
                  {count > 0 && (
                    <div className="flex items-center gap-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                      <Star size={12} className="text-warning" />
                      {t("cbt.sessionsCompleted", { count })}
                    </div>
                  )}
                </div>

                <Icon className="mt-4 text-brand" size={24} />
                <h2 className="mt-4 text-base font-semibold">{t(getExerciseTitleKey(exercise))}</h2>
                <p className="mt-2 leading-7 text-light-text-secondary dark:text-dark-text-secondary">
                  {t(descriptionKeys[exercise])}
                </p>
                <Link to={`/cbt?type=${exercise}`} className="mt-5 inline-flex rounded-btn bg-brand px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-dark hover:-translate-y-0.5 hover:shadow-md">
                  {t("cbt.startSession")}
                </Link>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
