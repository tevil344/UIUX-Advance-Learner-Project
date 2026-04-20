import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { MoodSlider } from "@/components/ui/MoodSlider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/stores/authStore";
import { submitJournalEntry } from "@/lib/mindeaseService";
import { logger } from "@/lib/logger";
import { supabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mic } from "lucide-react";

type JournalTab = "write" | "speak" | "mood";

export default function JournalScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<JournalTab>("write");
  const [text, setText] = useState("");
  const [mood, setMood] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [todayCount, setTodayCount] = useState(0);

  const tabs: { key: JournalTab; label: string }[] = [
    { key: "write", label: t("journal.writeTab") },
    { key: "speak", label: t("journal.speakTab") },
    { key: "mood", label: t("journal.moodTab") },
  ];

  const loadTodayCount = useCallback(async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const { count, error: countError } = await supabase
        .from("journal_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", startOfDay.toISOString());

      if (countError) throw countError;
      setTodayCount(count ?? 0);
    } catch (err) {
      logger.error("Failed to load journal metadata", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [t, user?.id]);

  useEffect(() => {
    loadTodayCount();
  }, [loadTodayCount]);

  const handleSubmit = async () => {
    if (!user?.id) return;
    setIsSubmitting(true);

    try {
      await submitJournalEntry({
        userId: user.id,
        text,
        mood,
      });

      setSubmitted(true);
      setText("");
      setMood(5);
      setTodayCount((prev) => prev + 1);
      setTimeout(() => {
        setSubmitted(false);
        navigate("/dashboard");
      }, 2000);
    } catch (err) {
      logger.error("Failed to save journal entry", err);
      setError(t("common.error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-light-bg dark:bg-dark-bg p-6 pb-24">
      <div className="max-w-xl mx-auto w-full flex-1 flex flex-col pt-6">
        {/* Header with back button */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center mb-6"
        >
          <button 
            onClick={() => navigate("/dashboard")}
            className="p-2 -ml-2 rounded-full hover:bg-light-bg-secondary dark:hover:bg-dark-bg-secondary transition-colors cursor-pointer mr-2"
          >
            <ArrowLeft className="text-light-text dark:text-dark-text" size={24} />
          </button>
          <h1 className="text-2xl font-bold text-light-text dark:text-dark-text">Journal</h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-row bg-light-bg-secondary dark:bg-dark-bg-secondary rounded-full p-1 mb-6"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-2.5 rounded-full items-center transition-colors cursor-pointer ${
                activeTab === tab.key ? "bg-brand text-white shadow-sm" : "bg-transparent text-light-text-secondary dark:text-dark-text-secondary hover:text-light-text dark:hover:text-dark-text"
              }`}
            >
              <span className="text-[14px] font-medium">{tab.label}</span>
            </button>
          ))}
        </motion.div>

        <Card variant="default" className="mb-4">
          {isLoading ? (
            <p className="text-base text-light-text-secondary dark:text-dark-text-secondary">
              {t("common.loading")}
            </p>
          ) : error ? (
            <div className="flex flex-col">
              <p className="text-base text-error">{error}</p>
              <Button
                title={t("common.retry")}
                onClick={loadTodayCount}
                variant="ghost"
                className="self-start px-0 mt-2"
              />
            </div>
          ) : todayCount === 0 ? (
            <p className="text-base text-light-text-secondary dark:text-dark-text-secondary">
              {t("journal.empty")}
            </p>
          ) : (
            <p className="text-base text-light-text-secondary dark:text-dark-text-secondary">
              {t("journal.entriesToday", { count: todayCount })}
            </p>
          )}
        </Card>

        <div className="flex-1 flex flex-col min-h-[300px]">
          <AnimatePresence mode="wait">
            {activeTab === "write" && (
              <motion.div 
                key="write"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col"
              >
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("journal.placeholder")}
                  className="bg-light-bg-secondary dark:bg-dark-bg-secondary text-light-text dark:text-dark-text text-base rounded-2xl p-4 flex-1 w-full outline-none focus:ring-2 focus:ring-brand/30 transition-all resize-none min-h-[200px]"
                />
              </motion.div>
            )}

            {activeTab === "speak" && (
              <motion.div
                key="speak"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex items-center justify-center"
              >
                <Card variant="elevated" className="flex flex-col items-center py-12 w-full">
                  <button className="w-24 h-24 rounded-full bg-brand/10 flex items-center justify-center mb-4 cursor-pointer hover:bg-brand/20 transition-colors">
                    <Mic className="text-brand" size={40} />
                  </button>
                  <p className="text-base text-light-text-secondary dark:text-dark-text-secondary font-medium">
                    {t("journal.tapToRecord")}
                  </p>
                  <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary mt-2 opacity-70">
                    {t("journal.voiceComingSoon")}
                  </p>
                </Card>
              </motion.div>
            )}

            {activeTab === "mood" && (
              <motion.div
                key="mood"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex items-center justify-center p-4"
              >
                <div className="w-full">
                  <MoodSlider
                    value={mood}
                    onChange={setMood}
                    lowLabel={t("firstCheckin.moodSliderLow")}
                    highLabel={t("firstCheckin.moodSliderHigh")}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-8">
          {submitted ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-success/10 rounded-full py-3.5 flex items-center justify-center"
            >
              <span className="text-base text-success font-medium">
                {t("journal.success")}
              </span>
            </motion.div>
          ) : (
            <Button
              title={isSubmitting ? t("journal.submitting") : t("journal.submit")}
              onClick={handleSubmit}
              size="lg"
              className="w-full"
              loading={isSubmitting}
              disabled={activeTab === "write" && !text.trim()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
