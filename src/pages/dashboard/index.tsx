import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { MOOD_EMOJIS } from "@/lib/constants";
import { fetchHomeDashboardData } from "@/lib/mindeaseService";
import { logger } from "@/lib/logger";
import { Sparkles, X } from "lucide-react";

const INTENTION_KEY = "mindease_daily_intention";
const INTENTION_DATE_KEY = "mindease_intention_date";

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function getSavedIntention(): string | null {
  const saved = localStorage.getItem(INTENTION_KEY);
  const date = localStorage.getItem(INTENTION_DATE_KEY);
  if (saved && date === getTodayStr()) return saved;
  return null;
}

function saveIntention(text: string) {
  localStorage.setItem(INTENTION_KEY, text);
  localStorage.setItem(INTENTION_DATE_KEY, getTodayStr());
}

function clearIntention() {
  localStorage.removeItem(INTENTION_KEY);
  localStorage.removeItem(INTENTION_DATE_KEY);
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState({
    todayMood: null as number | null,
    streak: 0,
    driftLevel: 0,
    hasUnreadInsight: false,
    unreadInsightId: null as string | null,
  });

  // Intention state
  const [intention, setIntention] = useState<string | null>(getSavedIntention());
  const [intentionInput, setIntentionInput] = useState("");
  const [showIntentionForm, setShowIntentionForm] = useState(false);

  const suggestions: string[] = t("home.intention.suggestions", { returnObjects: true, defaultValue: [] }) as string[];

  const handleSetIntention = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    saveIntention(trimmed);
    setIntention(trimmed);
    setIntentionInput("");
    setShowIntentionForm(false);
  };

  const handleClearIntention = () => {
    clearIntention();
    setIntention(null);
  };

  const loadDashboard = useCallback(async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      const result = await fetchHomeDashboardData(user.id);
      setData(result);
    } catch (err) {
      logger.error("Failed to load home dashboard", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [t, user?.id]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const moodEmoji = MOOD_EMOJIS.find((m) => m.score === data.todayMood)?.emoji ?? "🙂";

  const driftConfig = [
    { label: t("home.driftStable"), color: "text-success" },
    { label: t("home.driftMild"), color: "text-warning" },
    { label: t("home.driftModerate"), color: "text-warning" },
    { label: t("home.driftElevated"), color: "text-warning" },
  ];
  const currentDrift = driftConfig[data.driftLevel] ?? driftConfig[0];
  const showEmpty = !isLoading && !error && data.todayMood === null;

  return (
    <div className="flex flex-col min-h-screen bg-light-bg dark:bg-dark-bg p-6 pb-24">
      <div className="max-w-xl mx-auto w-full mt-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-3xl font-bold text-light-text dark:text-dark-text">
            {t("home.greeting", { alias: user?.alias ?? t("home.friend") })}
          </h1>
        </motion.div>

        {/* ── Daily Intention Card ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }} className="mt-5">
          <Card variant="elevated" className="relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} className="text-brand" />
              <h2 className="text-sm font-semibold">{t("home.intention.title")}</h2>
            </div>

            {intention && !showIntentionForm ? (
              <div className="flex items-start justify-between gap-3">
                <p className="text-base font-medium text-light-text dark:text-dark-text leading-7 italic">
                  "{intention}"
                </p>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => { setShowIntentionForm(true); setIntentionInput(intention); }}
                    className="text-xs text-brand font-medium hover:underline">
                    {t("home.intention.changeIntention")}
                  </button>
                  <button onClick={handleClearIntention}
                    className="p-1 rounded-full hover:bg-light-bg-secondary dark:hover:bg-dark-bg transition-colors">
                    <X size={14} className="text-light-text-secondary dark:text-dark-text-secondary" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  value={intentionInput}
                  onChange={(e) => setIntentionInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSetIntention(intentionInput)}
                  placeholder={t("home.intention.placeholder")}
                  className="w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(suggestions) ? suggestions : []).slice(0, 3).map((s, i) => (
                    <button key={i} type="button" onClick={() => handleSetIntention(s)}
                      className="rounded-full bg-brand/8 px-3 py-1 text-xs text-brand font-medium hover:bg-brand/15 transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
                {intentionInput.trim() && (
                  <Button title={t("home.intention.setIntention")} onClick={() => handleSetIntention(intentionInput)} size="sm" className="w-full" />
                )}
              </div>
            )}
          </Card>
        </motion.div>

        {isLoading && (
          <Card variant="default" className="mt-5">
            <p className="text-base text-light-text-secondary dark:text-dark-text-secondary">{t("common.loading")}</p>
          </Card>
        )}

        {error && (
          <Card variant="outlined" className="mt-5 border-error/40">
            <p className="text-base text-error">{error}</p>
            <Button title={t("common.retry")} onClick={loadDashboard} variant="ghost" className="self-start mt-2 px-0" />
          </Card>
        )}

        {showEmpty && (
          <Card variant="default" className="mt-5">
            <p className="text-base text-light-text-secondary dark:text-dark-text-secondary">{t("home.noEntries")}</p>
          </Card>
        )}

        {!isLoading && !error && (
          <>
            {!showEmpty && (
              <>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="flex flex-row gap-3 mt-5">
                  <Card variant="elevated" className="flex-1">
                    <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">{t("home.todayMood")}</p>
                    <div className="flex flex-row items-center mt-2">
                      <span className="text-[32px] mr-2 leading-none">{moodEmoji}</span>
                      <span className="text-2xl font-bold text-light-text dark:text-dark-text">{data.todayMood}/10</span>
                    </div>
                  </Card>
                  <Card variant="elevated" className="flex-1">
                    <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                      {data.streak > 0 ? t("home.streak", { count: data.streak }) : t("home.streakEmpty")}
                    </p>
                    <div className="flex flex-row items-center mt-2">
                      <span className="text-[32px] mr-2 leading-none">🔥</span>
                      <span className="text-2xl font-bold text-light-text dark:text-dark-text">{data.streak}</span>
                    </div>
                  </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
                  <Card variant="default" className="mt-4">
                    <div className="flex flex-row items-center justify-between">
                      <p className="text-base text-light-text dark:text-dark-text">{t("home.driftLabel")}</p>
                      <div className="flex flex-row items-center">
                        <div className={`w-2.5 h-2.5 rounded-full mr-2 ${data.driftLevel === 0 ? "bg-success" : "bg-warning"}`} />
                        <span className={`text-base font-medium ${currentDrift.color}`}>{currentDrift.label}</span>
                      </div>
                    </div>
                  </Card>
                </motion.div>

                {data.driftLevel >= 3 && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}>
                    <Card variant="elevated" className="mt-4 border border-success/30">
                      <p className="text-base text-light-text dark:text-dark-text">{t("crisis.heading")}</p>
                      <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary mt-2">{t("crisis.body")}</p>
                      <button onClick={() => navigate("/safety-checkin")} className="mt-3 cursor-pointer">
                        <span className="text-base text-success font-medium">{t("home.openSafetyCheckin")}</span>
                      </button>
                    </Card>
                  </motion.div>
                )}

                {data.hasUnreadInsight && data.unreadInsightId && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
                    <button className="w-full text-left cursor-pointer focus:outline-none" onClick={() => navigate(`/insight/${data.unreadInsightId}`)}>
                      <Card variant="outlined" className="mt-4 border-brand/30 hover:bg-brand/5 transition-colors">
                        <div className="flex flex-row items-center">
                          <span className="text-[24px] mr-3 leading-none">✨</span>
                          <div className="flex-1">
                            <span className="text-base text-light-text dark:text-dark-text font-medium">{t("home.weeklyInsight")}</span>
                          </div>
                          <span className="text-light-text-secondary dark:text-dark-text-secondary text-[18px]">→</span>
                        </div>
                      </Card>
                    </button>
                  </motion.div>
                )}
              </>
            )}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="mt-8">
              <h2 className="text-xl font-bold text-light-text dark:text-dark-text mb-4">{t("home.quickActions")}</h2>

              {[
                { to: "/journal", emoji: "📝", label: t("home.quickJournal") },
                { to: "/timeline", emoji: "📊", label: t("home.quickTimeline") },
                { to: "/cbt", emoji: "🧠", label: t("home.quickCbt") },
                { to: "/meditation", emoji: "🧘", label: t("home.quickMeditate") },
              ].map((action, i) => (
                <button key={action.to} className="w-full text-left cursor-pointer focus:outline-none mb-3" onClick={() => navigate(action.to)}>
                  <Card variant="elevated" className="hover:bg-light-bg dark:hover:bg-dark-bg transition-colors">
                    <div className="flex flex-row items-center">
                      <div className={`w-10 h-10 rounded-btn ${i === 3 ? "bg-brand/10" : i === 2 ? "bg-success/10" : i === 1 ? "bg-warning/10" : "bg-brand/10"} flex items-center justify-center mr-3`}>
                        <span className="text-[20px] leading-none">{action.emoji}</span>
                      </div>
                      <span className="text-base text-light-text dark:text-dark-text flex-1">{action.label}</span>
                      <span className="text-light-text-secondary dark:text-dark-text-secondary text-[18px]">→</span>
                    </div>
                  </Card>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
