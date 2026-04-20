import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { fetchLatestInsight, markInsightRead, type WeeklyInsightData } from "@/lib/mindeaseService";
import { useAuthStore } from "@/stores/authStore";
import { logger } from "@/lib/logger";

const widthClasses = [
  "w-0",
  "w-[10%]",
  "w-[20%]",
  "w-[30%]",
  "w-[40%]",
  "w-[50%]",
  "w-[60%]",
  "w-[70%]",
  "w-[80%]",
  "w-[90%]",
  "w-full",
];

function percentageWidthClass(value: number): string {
  const bucket = Math.max(0, Math.min(10, Math.round(value / 10)));
  return widthClasses[bucket] ?? "w-0";
}

export default function InsightsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [insight, setInsight] = useState<WeeklyInsightData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInsight = useCallback(async () => {
    if (!user?.id) return;
    try {
      setIsLoading(true);
      setError(null);
      const result = await fetchLatestInsight(user.id);
      setInsight(result);
      if (result && !result.is_read) {
        await markInsightRead(result.id);
      }
    } catch (err) {
      logger.error("Failed to load insight", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [t, user?.id]);

  useEffect(() => {
    loadInsight();
  }, [loadInsight]);

  const clusterName = insight?.dominant_cluster
    ? t(`insights.clusters.${insight.dominant_cluster}`, { defaultValue: insight.dominant_cluster })
    : "-";

  return (
    <div className="mx-auto min-h-screen w-full max-w-4xl px-5 py-8 lg:px-10">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-[22px] font-medium">{t("insights.title")}</h1>
      </motion.header>

      {isLoading && (
        <Card className="mt-6">
          <p className="text-light-text-secondary dark:text-dark-text-secondary">{t("common.loading")}</p>
        </Card>
      )}

      {error && (
        <Card variant="outlined" className="mt-6 border-warning/40">
          <p className="text-warning">{error}</p>
          <Button title={t("common.retry")} onClick={loadInsight} variant="ghost" className="mt-2 px-0" />
        </Card>
      )}

      {!isLoading && !error && !insight && (
        <Card className="mt-6">
          <p className="text-light-text-secondary dark:text-dark-text-secondary">{t("insights.noInsights")}</p>
        </Card>
      )}

      {!isLoading && !error && insight && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid gap-5">
          <Card variant="elevated">
            <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
              {t("insights.weekOf", { date: new Date(insight.week_start).toLocaleDateString() })}
            </p>
            <h2 className="mt-3 text-xl font-medium">{clusterName}</h2>
            <p className="mt-4 leading-7 text-light-text-secondary dark:text-dark-text-secondary">
              {insight.insight_copy}
            </p>
            <Button title={t("insights.insightCta")} onClick={() => navigate("/cbt")} className="mt-6" />
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <h3 className="text-base font-medium">{t("insights.topWords")}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {insight.top_words.map((word) => (
                  <span key={word.word} className="rounded-full bg-brand/10 px-3 py-1.5 text-sm text-brand">
                    {word.word} · {word.count}
                  </span>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="text-base font-medium">{t("insights.clusterBreakdown")}</h3>
              <div className="mt-4 space-y-3">
                {Object.entries(insight.cluster_percentages).map(([cluster, value]) => (
                  <div key={cluster}>
                    <div className="flex justify-between text-sm">
                      <span>{t(`insights.clusters.${cluster}`, { defaultValue: cluster })}</span>
                      <span className="text-light-text-secondary dark:text-dark-text-secondary">{Math.round(value)}%</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-light-bg-secondary dark:bg-dark-bg">
                      <div className={`h-2 rounded-full bg-success ${percentageWidthClass(value)}`} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </motion.div>
      )}
    </div>
  );
}
