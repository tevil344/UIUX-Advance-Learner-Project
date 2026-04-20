import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpenText, Brain, Home, Pause, Play, Square, Volume2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type SoundType = "silence" | "rain" | "ocean" | "forest" | "whiteNoise" | "fireplace";
type MeditationState = "setup" | "active" | "paused" | "complete";

const DURATIONS = [3, 5, 10, 15];

const SOUND_ICONS: Record<SoundType, string> = {
  silence: "🤫",
  rain: "🌧️",
  ocean: "🌊",
  forest: "🌲",
  whiteNoise: "📻",
  fireplace: "🔥",
};

const SOUNDS: SoundType[] = ["silence", "rain", "ocean", "forest", "whiteNoise", "fireplace"];

// Generate ambient noise via Web Audio API
function createNoiseGenerator(ctx: AudioContext, type: SoundType): { start: () => void; stop: () => void } {
  let source: AudioBufferSourceNode | OscillatorNode | null = null;
  let gain: GainNode | null = null;

  return {
    start() {
      gain = ctx.createGain();
      gain.gain.value = 0.15;
      gain.connect(ctx.destination);

      if (type === "silence") return;

      if (type === "whiteNoise" || type === "rain" || type === "fireplace") {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (type === "rain" ? 0.3 : type === "fireplace" ? 0.15 : 0.5);
        }
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.loop = true;

        if (type === "rain") {
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = 800;
          node.connect(filter);
          filter.connect(gain);
        } else if (type === "fireplace") {
          const filter = ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.frequency.value = 300;
          filter.Q.value = 0.5;
          node.connect(filter);
          filter.connect(gain);
        } else {
          node.connect(gain);
        }
        node.start();
        source = node;
      } else {
        // ocean / forest → low oscillator hum
        const osc = ctx.createOscillator();
        osc.type = type === "ocean" ? "sine" : "triangle";
        osc.frequency.value = type === "ocean" ? 60 : 120;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = type === "ocean" ? 200 : 400;
        osc.connect(filter);
        filter.connect(gain);
        osc.start();
        source = osc;
      }
    },
    stop() {
      try { source?.stop(); } catch { /* ignore */ }
      try { gain?.disconnect(); } catch { /* ignore */ }
    },
  };
}

export default function MeditationScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [duration, setDuration] = useState(5);
  const [sound, setSound] = useState<SoundType>("silence");
  const [state, setState] = useState<MeditationState>("setup");
  const [elapsed, setElapsed] = useState(0);
  const [showBreathe, setShowBreathe] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const totalSeconds = duration * 60;
  const remaining = Math.max(0, totalSeconds - elapsed);
  const progress = totalSeconds > 0 ? elapsed / totalSeconds : 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  // SVG ring calculations
  const RADIUS = 110;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    audioRef.current?.stop();
    audioRef.current = null;
    try { ctxRef.current?.close(); } catch { /* ignore */ }
    ctxRef.current = null;
  }, []);

  useEffect(() => () => { stopTimer(); stopAudio(); }, [stopTimer, stopAudio]);

  // Auto-complete
  useEffect(() => {
    if (state === "active" && elapsed >= totalSeconds) {
      stopTimer();
      stopAudio();
      setState("complete");
    }
  }, [elapsed, totalSeconds, state, stopTimer, stopAudio]);

  const handleStart = () => {
    setState("active");
    setElapsed(0);

    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const gen = createNoiseGenerator(ctx, sound);
    gen.start();
    audioRef.current = gen;

    intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
  };

  const handlePause = () => {
    setState("paused");
    stopTimer();
    try { ctxRef.current?.suspend(); } catch { /* ignore */ }
  };

  const handleResume = () => {
    setState("active");
    try { ctxRef.current?.resume(); } catch { /* ignore */ }
    intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
  };

  const handleStop = () => {
    stopTimer();
    stopAudio();
    setState("complete");
  };

  const handleReset = () => {
    stopTimer();
    stopAudio();
    setState("setup");
    setElapsed(0);
  };

  // Breathing phase for overlay
  const breathePhase = (() => {
    if (!showBreathe || state !== "active") return null;
    const cycle = 19; // 4+7+8
    const pos = elapsed % cycle;
    if (pos < 4) return "inhale";
    if (pos < 11) return "hold";
    return "exhale";
  })();

  if (state === "complete") {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-5 py-12">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
          <div className="text-6xl animate-sparkle mb-6">🧘</div>
          <h2 className="text-2xl font-semibold gradient-text">{t("meditation.sessionComplete")}</h2>
          <p className="mt-3 text-light-text-secondary dark:text-dark-text-secondary">
            {t("meditation.totalTime", { minutes: Math.ceil(elapsed / 60) })}
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3 w-full max-w-md">
            <button onClick={() => navigate("/journal")}
              className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg-secondary dark:hover:bg-brand/15">
              <BookOpenText size={20} />
              {t("meditation.journalCta")}
            </button>
            <button onClick={() => navigate("/cbt")}
              className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg-secondary dark:hover:bg-brand/15">
              <Brain size={20} />
              {t("meditation.cbtCta")}
            </button>
            <button onClick={() => navigate("/dashboard")}
              className="flex flex-col items-center gap-2 rounded-card bg-light-bg-secondary p-4 text-xs font-medium transition-all hover:bg-brand/10 hover:text-brand dark:bg-dark-bg-secondary dark:hover:bg-brand/15">
              <Home size={20} />
              {t("meditation.dashboardCta")}
            </button>
          </div>
          <button onClick={handleReset} className="mt-4 text-sm text-brand font-medium hover:underline">{t("common.back")}</button>
        </motion.div>
      </div>
    );
  }

  if (state === "active" || state === "paused") {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-5 py-12 ambient-gradient rounded-card">
        <div className="relative flex items-center justify-center">
          <svg width="260" height="260" className="-rotate-90">
            <circle cx="130" cy="130" r={RADIUS} fill="none" strokeWidth="6" className="timer-ring-bg" />
            <circle cx="130" cy="130" r={RADIUS} fill="none" strokeWidth="6" strokeLinecap="round"
              className="timer-ring-progress"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-dark-text tabular-nums">
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
            {breathePhase && (
              <motion.span key={breathePhase} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="mt-2 text-sm font-medium text-brand">
                {breathePhase === "inhale" ? t("cbt.breathe.inhale") : breathePhase === "hold" ? t("cbt.breathe.hold") : t("cbt.breathe.exhale")}
              </motion.span>
            )}
          </div>
        </div>

        <div className="mt-8 flex items-center gap-4">
          {state === "active" ? (
            <button onClick={handlePause} className="w-14 h-14 rounded-full bg-dark-text/10 flex items-center justify-center hover:bg-dark-text/20 transition-colors">
              <Pause size={24} className="text-dark-text" />
            </button>
          ) : (
            <button onClick={handleResume} className="w-14 h-14 rounded-full bg-brand/20 flex items-center justify-center hover:bg-brand/30 transition-colors">
              <Play size={24} className="text-brand" />
            </button>
          )}
          <button onClick={handleStop} className="w-14 h-14 rounded-full bg-warning/20 flex items-center justify-center hover:bg-warning/30 transition-colors">
            <Square size={20} className="text-warning" />
          </button>
        </div>

        <button onClick={() => setShowBreathe(!showBreathe)}
          className={`mt-6 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
            showBreathe ? "bg-brand/30 text-brand" : "bg-dark-text/10 text-dark-text-secondary"
          }`}
        >
          {t("meditation.breatheToggle")}
        </button>
      </div>
    );
  }

  // Setup view
  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-5 py-8 lg:px-10">
      <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-[26px] font-semibold tracking-tight">{t("meditation.title")}</h1>
        <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
          {t("meditation.subtitle")}
        </p>
      </motion.header>

      <div className="mt-8 grid gap-6">
        <Card variant="elevated">
          <h2 className="text-base font-medium flex items-center gap-2">
            ⏱️ {t("meditation.duration")}
          </h2>
          <div className="mt-4 flex gap-3">
            {DURATIONS.map((d) => (
              <button key={d} onClick={() => setDuration(d)}
                className={`flex-1 rounded-btn py-3 text-center text-sm font-semibold transition-all ${
                  d === duration
                    ? "bg-brand text-white shadow-sm scale-105"
                    : "bg-light-bg-secondary dark:bg-dark-bg text-light-text-secondary dark:text-dark-text-secondary hover:bg-brand/10"
                }`}
              >
                {d} {t("common.minutes")}
              </button>
            ))}
          </div>
        </Card>

        <Card variant="elevated">
          <h2 className="text-base font-medium flex items-center gap-2">
            <Volume2 size={18} /> {t("meditation.soundscape")}
          </h2>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {SOUNDS.map((s) => (
              <button key={s} onClick={() => setSound(s)}
                className={`rounded-card p-4 text-center transition-all ${
                  s === sound
                    ? "bg-brand/10 border-2 border-brand/40 scale-105"
                    : "bg-light-bg-secondary dark:bg-dark-bg border-2 border-transparent hover:border-brand/20"
                }`}
              >
                <span className="text-2xl block">{SOUND_ICONS[s]}</span>
                <span className="text-xs font-medium mt-2 block">{t(`meditation.sounds.${s}`)}</span>
              </button>
            ))}
          </div>
        </Card>

        <Button title={t("meditation.start")} onClick={handleStart} size="lg" className="w-full" />
      </div>
    </div>
  );
}
