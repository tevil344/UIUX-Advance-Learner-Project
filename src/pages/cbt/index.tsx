import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, Brain, ListChecks, Send, Sparkles, Wind, Bot, User,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MoodSlider } from "@/components/ui/MoodSlider";
import { useAuthStore } from "@/stores/authStore";
import {
  fetchHomeDashboardData, fetchLatestInsight, fetchCbtSessions,
  getExerciseOptions, getExerciseTitleKey, requestCbtCompanionReply,
  saveCbtSession, type CbtSessionData,
} from "@/lib/mindeaseService";
import type { CbtExerciseType } from "@/lib/constants";
import { logger } from "@/lib/logger";

import BreathingExercise from "./breathing";
import ThoughtWizard, { type ThoughtRecordData } from "./thought-wizard";
import DistortionDetector, { type DistortionResult } from "./distortion-detector";
import BehaviouralActivation, { type ActivationResult } from "./behavioural-activation";
import SessionSummary from "./session-summary";

type ChatMessage = { role: "user" | "assistant"; content: string; ts?: number };
type CompanionTrend = "improving" | "stable" | "dipping";
type ViewMode = "chat" | "breathing" | "wizard" | "distortion" | "activation" | "summary";

const exerciseIcons: Record<CbtExerciseType, typeof ListChecks> = {
  thought_record: ListChecks,
  cognitive_reframing: Brain,
  behavioural_activation: Activity,
  breathing_478: Wind,
};

const exerciseDescriptionKeys: Record<CbtExerciseType, string> = {
  thought_record: "cbt.exerciseDescriptions.thoughtRecord",
  cognitive_reframing: "cbt.exerciseDescriptions.cognitiveReframing",
  behavioural_activation: "cbt.exerciseDescriptions.behaviouralActivation",
  breathing_478: "cbt.exerciseDescriptions.breathing",
};

function isExerciseType(value: string): value is CbtExerciseType {
  return getExerciseOptions().includes(value as CbtExerciseType);
}

function getSessionTrend(sessions: CbtSessionData[]): CompanionTrend {
  const deltas = sessions
    .slice(0, 5)
    .map((s) => (s.mood_after ?? s.mood_before ?? 5) - (s.mood_before ?? 5));
  if (deltas.length === 0) return "stable";
  const avg = deltas.reduce((sum, d) => sum + d, 0) / deltas.length;
  if (avg >= 0.5) return "improving";
  if (avg <= -0.5) return "dipping";
  return "stable";
}

function daysAgoFromIso(isoDate: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 86400000));
}

export default function CbtScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [searchParams] = useSearchParams();
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [exercise, setExercise] = useState<CbtExerciseType>("thought_record");
  const [moodBefore, setMoodBefore] = useState(5);
  const [moodAfter, setMoodAfter] = useState(5);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessions, setSessions] = useState<CbtSessionData[]>([]);
  const [trend, setTrend] = useState<CompanionTrend>("stable");
  const [driftLevel, setDriftLevel] = useState(0);
  const [dominantCluster, setDominantCluster] = useState<string | null>(null);
  const [topWords, setTopWords] = useState<string[]>([]);
  const [isReplying, setIsReplying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("chat");

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isReplying]);

  const loadSessions = useCallback(async () => {
    if (!user?.id) return;
    try {
      setIsLoading(true);
      setError(null);
      const [sessionsData, dashboardData, latestInsight] = await Promise.all([
        fetchCbtSessions(user.id),
        fetchHomeDashboardData(user.id),
        fetchLatestInsight(user.id),
      ]);
      setSessions(sessionsData);
      setTrend(getSessionTrend(sessionsData));
      setDriftLevel(dashboardData.driftLevel);
      setDominantCluster(latestInsight?.dominant_cluster ?? null);
      setTopWords(
        (latestInsight?.top_words ?? [])
          .map((item) => item.word)
          .filter((w): w is string => Boolean(w))
      );
    } catch (err) {
      logger.error("Failed to load CBT sessions", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [t, user?.id]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  useEffect(() => {
    const requested = searchParams.get("type") ?? "";
    if (isExerciseType(requested)) setExercise(requested);
  }, [searchParams]);

  const openingPrompt = useMemo(() => {
    const key = exercise === "breathing_478" ? "breathing" :
      exercise === "behavioural_activation" ? "behaviouralActivation" :
      exercise === "cognitive_reframing" ? "cognitiveReframing" : "thoughtRecord";
    return t(`cbt.opening.${key}`);
  }, [exercise, t]);

  const quickPromptOptions = useMemo(() => {
    const map: Record<CbtExerciseType, string[]> = {
      thought_record: [
        t("cbt.quickPrompts.thoughtRecord.1", { defaultValue: "I keep thinking I messed everything up." }),
        t("cbt.quickPrompts.thoughtRecord.2", { defaultValue: "What is evidence for and against this thought?" }),
      ],
      cognitive_reframing: [
        t("cbt.quickPrompts.cognitiveReframing.1", { defaultValue: "I am assuming the worst and cannot stop." }),
        t("cbt.quickPrompts.cognitiveReframing.2", { defaultValue: "Help me spot the distortion in this thought." }),
      ],
      behavioural_activation: [
        t("cbt.quickPrompts.behaviouralActivation.1", { defaultValue: "I have no motivation for anything today." }),
        t("cbt.quickPrompts.behaviouralActivation.2", { defaultValue: "Help me choose one activity under 10 minutes." }),
      ],
      breathing_478: [
        t("cbt.quickPrompts.breathing.1", { defaultValue: "My body feels tense and restless." }),
        t("cbt.quickPrompts.breathing.2", { defaultValue: "Guide me through one full breathing round." }),
      ],
    };
    return map[exercise];
  }, [exercise, t]);

  const latestSession = sessions[0] ?? null;
  const daysAgo = latestSession?.created_at ? daysAgoFromIso(latestSession.created_at) : 0;
  const moodDelta = moodAfter - moodBefore;
  const moodDeltaLabel = moodDelta > 0
    ? t("cbt.deltaUp", { defaultValue: "Mood improved by +{{value}}", value: moodDelta })
    : moodDelta < 0
      ? t("cbt.deltaDown", { defaultValue: "Mood changed by {{value}}", value: moodDelta })
      : t("cbt.deltaStable", { defaultValue: "Mood stayed steady" });
  const trendLabel = t(`cbt.trend.${trend}`, { defaultValue: trend });
  const showSafetyNudge = driftLevel >= 3;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user?.id || !input.trim() || isReplying) return;
    const userMsg: ChatMessage = { role: "user", content: input.trim(), ts: Date.now() };
    const prior = [...messages, userMsg];
    setMessages(prior);
    setInput("");
    try {
      setIsReplying(true);
      const reply = await requestCbtCompanionReply({
        message: userMsg.content, exerciseType: exercise, moodScore: moodBefore,
        userLanguage: user.language, trend, driftLevel, dominantCluster, topWords,
        lastExercise: latestSession?.exercise_type ?? null, daysAgo,
        recentMessages: prior.slice(-6),
      });
      setMessages((cur) => [...cur, { role: "assistant", content: reply, ts: Date.now() }]);
    } catch (err) {
      logger.error("Failed to get CBT companion response", err);
      setMessages((cur) => [...cur, { role: "assistant", content: t("cbt.fallbackReply"), ts: Date.now() }]);
    } finally {
      setIsReplying(false);
    }
  };

  const handleStart = () => {
    if (exercise === "breathing_478") {
      setViewMode("breathing");
      return;
    }
    if (exercise === "thought_record") {
      setViewMode("wizard");
      return;
    }
    if (exercise === "cognitive_reframing") {
      setViewMode("distortion");
      return;
    }
    if (exercise === "behavioural_activation") {
      setViewMode("activation");
      return;
    }
    // fallback → chat
    setViewMode("chat");
    setMessages([
      { role: "assistant", content: openingPrompt, ts: Date.now() },
      { role: "assistant", content: t("cbt.openingFollowup"), ts: Date.now() },
    ]);
  };

  const saveAndShowSummary = async (extraMessages: ChatMessage[] = []) => {
    if (!user?.id) return;
    const allMsgs = [...messages, ...extraMessages];
    try {
      setIsSaving(true);
      await saveCbtSession({
        userId: user.id, exerciseType: exercise, moodBefore, moodAfter,
        dominantClusterContext: sessions[0]?.dominant_cluster_context ?? null,
        messages: allMsgs,
      });
      setViewMode("summary");
      await loadSessions();
    } catch (err) {
      logger.error("Failed to save CBT session", err);
      setError(t("common.error"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleBreathingComplete = (tensionBefore: number, tensionAfter: number) => {
    const msgs: ChatMessage[] = [
      { role: "assistant", content: `Breathing complete. Tension: ${tensionBefore} → ${tensionAfter}.`, ts: Date.now() },
    ];
    setMessages(msgs);
    setMoodAfter(tensionAfter <= tensionBefore ? Math.min(10, moodBefore + 1) : moodBefore);
    saveAndShowSummary(msgs);
  };

  const handleWizardComplete = (data: ThoughtRecordData) => {
    const summary = `Situation: ${data.situation}\nThought: ${data.thought}\nEvidence For: ${data.evidenceFor}\nEvidence Against: ${data.evidenceAgainst}\nBalanced: ${data.balanced}\nBelief: ${data.beliefRating}%`;
    const msgs: ChatMessage[] = [
      { role: "user", content: summary, ts: Date.now() },
      { role: "assistant", content: "You've done meaningful work here. The balanced thought you wrote shows real self-awareness.", ts: Date.now() },
    ];
    setMessages(msgs);
    if (data.beliefRating < 50) setMoodAfter(Math.min(10, moodBefore + 1));
    saveAndShowSummary(msgs);
  };

  const handleDistortionComplete = (result: DistortionResult) => {
    const msgs: ChatMessage[] = [
      { role: "user", content: `Distortion: ${result.name}\nReframed: ${result.reframedThought}`, ts: Date.now() },
      { role: "assistant", content: `Naming the "${result.name}" pattern is a real skill. Your reframed thought is more balanced and self-compassionate.`, ts: Date.now() },
    ];
    setMessages(msgs);
    setMoodAfter(Math.min(10, moodBefore + 1));
    saveAndShowSummary(msgs);
  };

  const handleActivationComplete = (result: ActivationResult) => {
    const summary = `Activity: ${result.activity}\nWhen: ${result.when}\nEnergy: ${result.energyLevel}/5${
      result.barrier ? `\nBarrier: ${result.barrier}` : ""
    }${result.copingPlan ? `\nIf-then plan: ${result.copingPlan}` : ""}`;
    const msgs: ChatMessage[] = [
      { role: "user", content: summary, ts: Date.now() },
      { role: "assistant", content: `You've built a solid activation plan. Scheduling "${result.activity}" for ${result.when.toLowerCase()} is a real act of self-care. Even if you only do part of it, showing up matters.`, ts: Date.now() },
    ];
    setMessages(msgs);
    setMoodAfter(Math.min(10, moodBefore + 1));
    saveAndShowSummary(msgs);
  };

  const handleChatComplete = async () => {
    if (messages.length < 3 || isReplying) return;
    await saveAndShowSummary();
  };

  const resetSession = () => {
    setViewMode("chat");
    setMessages([]);
    setInput("");
    setMoodAfter(5);
  };

  const handleExerciseChange = (next: CbtExerciseType) => {
    setExercise(next);
    resetSession();
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-5 py-8 lg:px-10">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">{t("cbt.title")}</h1>
          <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
            {t("cbt.subtitle")}
          </p>
        </div>
        <Link to="/cbt/exercises" className="rounded-btn border border-light-text-secondary/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-light-bg-secondary/80 dark:border-dark-text-secondary/20 dark:hover:bg-dark-bg-secondary">
          {t("cbt.exercises")}
        </Link>
      </motion.header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[320px_1fr]">
        {/* ── Left sidebar ── */}
        <div className="grid gap-5">
          {/* Exercise selector */}
          <Card>
            <div className="mt-3 grid gap-2">
              {getExerciseOptions().map((option) => (
                <button key={option} type="button" onClick={() => handleExerciseChange(option)}
                  className={`rounded-btn border px-3 py-3 text-left text-sm transition-all duration-200 ${
                    option === exercise
                      ? "border-brand/30 bg-brand/10 text-brand shadow-sm"
                      : "border-transparent bg-light-bg-secondary dark:bg-dark-bg hover:border-brand/15 hover:bg-brand/5"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5">
                      {(() => { const Icon = exerciseIcons[option]; return <Icon size={17} />; })()}
                    </span>
                    <div>
                      <p className="font-semibold">{t(getExerciseTitleKey(option))}</p>
                      <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                        {t(exerciseDescriptionKeys[option])}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Mood sliders */}
          <Card>
            <p className="text-sm font-semibold">{t("cbt.moodBefore")}</p>
            <MoodSlider value={moodBefore} onChange={setMoodBefore} showEmoji={false} />
            <p className="mt-5 text-sm font-semibold">{t("cbt.moodAfter")}</p>
            <div className="mt-3">
              <MoodSlider value={moodAfter} onChange={setMoodAfter} showEmoji={false} />
            </div>
            <p className={`mt-4 text-sm font-medium ${moodDelta >= 0 ? "text-success" : "text-warning"}`}>
              {moodDeltaLabel}
            </p>
          </Card>

          {/* History */}
          <Card>
            <h2 className="text-base font-medium">{t("cbt.history")}</h2>
            {isLoading && <p className="mt-3 text-sm text-light-text-secondary dark:text-dark-text-secondary">{t("common.loading")}</p>}
            {error && <p className="mt-3 text-sm text-warning">{error}</p>}
            {!isLoading && sessions.length === 0 && (
              <p className="mt-3 text-sm text-light-text-secondary dark:text-dark-text-secondary">{t("cbt.noSessions")}</p>
            )}
            <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
              {sessions.map((session) => (
                <div key={session.id} className="rounded-btn bg-light-bg-secondary p-3 text-sm dark:bg-dark-bg">
                  <p className="font-medium">{t(getExerciseTitleKey(session.exercise_type))}</p>
                  <p className="mt-1 text-light-text-secondary dark:text-dark-text-secondary">
                    {new Date(session.created_at).toLocaleDateString()} · {t("cbt.deltaCompact", {
                      defaultValue: "delta {{value}}",
                      value: (session.mood_after ?? 5) - (session.mood_before ?? 5),
                    })}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {showSafetyNudge && (
            <Card className="border border-warning/35">
              <p className="text-sm font-semibold text-warning">{t("cbt.safetyNudge")}</p>
              <Link className="mt-3 inline-block text-sm font-semibold text-brand" to="/safety-checkin">
                {t("home.openSafetyCheckin")}
              </Link>
            </Card>
          )}
        </div>

        {/* ── Main content area ── */}
        <Card variant="elevated" className="flex min-h-[560px] flex-col">
          {/* Header bar */}
          <div className="mb-4 flex items-center justify-between rounded-btn bg-brand/10 px-3 py-2 text-sm text-brand">
            <div className="flex items-center gap-2">
              <Sparkles size={16} />
              <span className="font-semibold">{t(getExerciseTitleKey(exercise))}</span>
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.08em]">{trendLabel}</span>
          </div>

          <AnimatePresence mode="wait">
            {/* ── Summary view ── */}
            {viewMode === "summary" && (
              <motion.div key="summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <SessionSummary
                  exerciseType={exercise}
                  moodBefore={moodBefore}
                  moodAfter={moodAfter}
                  onAnotherSession={resetSession}
                />
              </motion.div>
            )}

            {/* ── Breathing view ── */}
            {viewMode === "breathing" && (
              <motion.div key="breathing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex items-center justify-center">
                <BreathingExercise onComplete={handleBreathingComplete} />
              </motion.div>
            )}

            {/* ── Thought wizard view ── */}
            {viewMode === "wizard" && (
              <motion.div key="wizard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-y-auto">
                <ThoughtWizard onComplete={handleWizardComplete} />
              </motion.div>
            )}

            {/* ── Distortion detector view ── */}
            {viewMode === "distortion" && (
              <motion.div key="distortion" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-y-auto">
                <DistortionDetector onComplete={handleDistortionComplete} />
              </motion.div>
            )}

            {/* ── Behavioural activation view ── */}
            {viewMode === "activation" && (
              <motion.div key="activation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-y-auto">
                <BehaviouralActivation onComplete={handleActivationComplete} />
              </motion.div>
            )}

            {/* ── Chat view ── */}
            {viewMode === "chat" && (
              <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <p className="max-w-sm text-light-text-secondary dark:text-dark-text-secondary">{openingPrompt}</p>
                      <Button title={t("cbt.startSession")} onClick={handleStart} className="mt-5" />
                      <div className="mt-5 flex max-w-lg flex-wrap justify-center gap-2">
                        {quickPromptOptions.map((prompt) => (
                          <button key={prompt} type="button"
                            onClick={() => { setInput(prompt); setTimeout(handleStart, 0); }}
                            className="rounded-full border border-light-text-secondary/20 px-3 py-1.5 text-xs text-light-text-secondary transition-colors hover:text-light-text dark:border-dark-text-secondary/25 dark:text-dark-text-secondary dark:hover:text-dark-text"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((message, index) => (
                      <motion.div
                        key={`${message.role}-${index}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className={`flex gap-2.5 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                      >
                        <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
                          message.role === "user" ? "bg-brand/15" : "bg-success/15"
                        }`}>
                          {message.role === "user" ? <User size={14} className="text-brand" /> : <Bot size={14} className="text-success" />}
                        </div>
                        <div className={`max-w-[78%] rounded-card px-4 py-3 leading-7 msg-enter ${
                          message.role === "user"
                            ? "bg-brand text-white"
                            : "bg-light-bg-secondary text-light-text dark:bg-dark-bg dark:text-dark-text"
                        }`}>
                          <p className="whitespace-pre-wrap">{message.content}</p>
                        </div>
                      </motion.div>
                    ))
                  )}

                  {isReplying && (
                    <div className="flex gap-2.5">
                      <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center bg-success/15">
                        <Bot size={14} className="text-success" />
                      </div>
                      <div className="rounded-card bg-light-bg-secondary px-4 py-3 dark:bg-dark-bg">
                        <div className="flex gap-1.5 items-center h-5">
                          <span className="typing-dot bg-brand/60" />
                          <span className="typing-dot bg-brand/60" />
                          <span className="typing-dot bg-brand/60" />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {messages.length > 0 && (
                  <div className="mt-5 border-t border-light-text-secondary/10 pt-4 dark:border-dark-text-secondary/10">
                    <form onSubmit={handleSubmit} className="flex gap-2">
                      <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={t("cbt.messagePlaceholder")}
                        className="min-w-0 flex-1 rounded-btn bg-light-bg-secondary px-4 py-3 text-base outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60 dark:bg-dark-bg"
                        disabled={isReplying || isSaving}
                      />
                      <button type="submit" className="rounded-btn bg-brand px-4 text-white disabled:opacity-60" disabled={isReplying || isSaving || !input.trim()}>
                        <Send size={18} />
                      </button>
                    </form>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {quickPromptOptions.map((prompt) => (
                        <button key={prompt} type="button" onClick={() => setInput(prompt)}
                          className="rounded-full border border-light-text-secondary/20 px-3 py-1.5 text-xs text-light-text-secondary transition-colors hover:text-light-text dark:border-dark-text-secondary/25 dark:text-dark-text-secondary dark:hover:text-dark-text"
                          disabled={isReplying || isSaving}
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                    <Button
                      title={isSaving ? t("journal.submitting") : t("cbt.complete")}
                      onClick={handleChatComplete}
                      loading={isSaving}
                      variant="secondary"
                      className="mt-3 w-full"
                      disabled={messages.length < 3 || isReplying}
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
    </div>
  );
}
