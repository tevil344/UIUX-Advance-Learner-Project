import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";

type Phase = "idle" | "getReady" | "inhale" | "hold" | "exhale" | "complete";

const INHALE_MS = 4000;
const HOLD_MS = 7000;
const EXHALE_MS = 8000;
const TOTAL_ROUNDS = 3;
const GET_READY_MS = 3000;

interface BreathingExerciseProps {
  onComplete: (tensionBefore: number, tensionAfter: number) => void;
}

export default function BreathingExercise({ onComplete }: BreathingExerciseProps) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(1);
  const [tensionBefore, setTensionBefore] = useState(3);
  const [tensionAfter, setTensionAfter] = useState(3);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const startCountdown = useCallback((durationMs: number) => {
    setCountdown(Math.ceil(durationMs / 1000));
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }, []);

  const runCycle = useCallback(
    (currentRound: number) => {
      // Inhale
      setPhase("inhale");
      startCountdown(INHALE_MS);

      timerRef.current = setTimeout(() => {
        // Hold
        setPhase("hold");
        startCountdown(HOLD_MS);

        timerRef.current = setTimeout(() => {
          // Exhale
          setPhase("exhale");
          startCountdown(EXHALE_MS);

          timerRef.current = setTimeout(() => {
            if (currentRound < TOTAL_ROUNDS) {
              setRound(currentRound + 1);
              runCycle(currentRound + 1);
            } else {
              setPhase("complete");
              clearTimers();
            }
          }, EXHALE_MS);
        }, HOLD_MS);
      }, INHALE_MS);
    },
    [startCountdown, clearTimers]
  );

  const handleStart = () => {
    setPhase("getReady");
    setRound(1);
    startCountdown(GET_READY_MS);

    timerRef.current = setTimeout(() => {
      runCycle(1);
    }, GET_READY_MS);
  };

  const phaseLabel: Record<Phase, string> = {
    idle: "",
    getReady: t("cbt.breathe.getReady"),
    inhale: t("cbt.breathe.inhale"),
    hold: t("cbt.breathe.hold"),
    exhale: t("cbt.breathe.exhale"),
    complete: t("cbt.breathe.complete"),
  };

  const circleClass =
    phase === "inhale" ? "inhale" :
    phase === "hold" ? "hold" :
    phase === "exhale" ? "exhale" : "idle";

  if (phase === "idle") {
    return (
      <div className="flex flex-col items-center gap-6 py-8">
        <div className="breathe-circle idle flex items-center justify-center">
          <span className="text-4xl">🌬️</span>
        </div>
        <p className="text-center text-light-text-secondary dark:text-dark-text-secondary max-w-sm">
          {t("cbt.opening.breathing")}
        </p>
        <div className="w-full max-w-xs">
          <p className="text-sm font-semibold mb-2">{t("cbt.breathe.tensionBefore")}</p>
          <div className="flex gap-2 justify-center">
            {[1, 2, 3, 4, 5].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTensionBefore(v)}
                className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${
                  v === tensionBefore
                    ? "bg-brand text-white scale-110"
                    : "bg-light-bg-secondary dark:bg-dark-bg text-light-text-secondary dark:text-dark-text-secondary"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <Button title={t("cbt.breathe.start")} onClick={handleStart} />
      </div>
    );
  }

  if (phase === "complete") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-6 py-8"
      >
        <div className="text-5xl animate-sparkle">✨</div>
        <h3 className="text-xl font-semibold gradient-text">{t("cbt.breathe.complete")}</h3>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary text-center max-w-sm">
          {t("cbt.breathe.wellDone")}
        </p>
        <div className="w-full max-w-xs">
          <p className="text-sm font-semibold mb-2">{t("cbt.breathe.tensionAfter")}</p>
          <div className="flex gap-2 justify-center">
            {[1, 2, 3, 4, 5].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTensionAfter(v)}
                className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${
                  v === tensionAfter
                    ? "bg-brand text-white scale-110"
                    : "bg-light-bg-secondary dark:bg-dark-bg text-light-text-secondary dark:text-dark-text-secondary"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <Button
          title={t("cbt.complete")}
          onClick={() => onComplete(tensionBefore, tensionAfter)}
        />
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <p className="text-xs font-semibold text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-widest">
        {t("cbt.breathe.round", { current: round, total: TOTAL_ROUNDS })}
      </p>

      <div className="relative flex items-center justify-center">
        <div className={`breathe-circle ${circleClass} flex items-center justify-center`}>
          <AnimatePresence mode="wait">
            <motion.span
              key={phase}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="text-3xl font-bold text-brand"
            >
              {countdown}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={phase}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="text-lg font-semibold text-brand"
        >
          {phaseLabel[phase]}
        </motion.p>
      </AnimatePresence>

      <div className="flex gap-1.5">
        {(["inhale", "hold", "exhale"] as const).map((p) => (
          <div
            key={p}
            className={`h-1.5 w-8 rounded-full transition-colors ${
              phase === p ? "bg-brand" : "bg-light-bg-secondary dark:bg-dark-bg"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
