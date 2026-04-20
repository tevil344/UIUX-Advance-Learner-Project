import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  Check, Footprints, HandHeart, MessageCircleHeart,
  Paintbrush, Sparkles, TreePine, Music,
} from "lucide-react";

export interface ActivationResult {
  energyLevel: number;
  category: string;
  activity: string;
  when: string;
  barrier: string;
  copingPlan: string;
}

interface BehaviouralActivationProps {
  onComplete: (result: ActivationResult) => void;
}

type Step = "energy" | "category" | "activity" | "schedule" | "barriers" | "commit";

const CATEGORIES = [
  { key: "physical", icon: Footprints, color: "text-success" },
  { key: "social", icon: MessageCircleHeart, color: "text-brand" },
  { key: "creative", icon: Paintbrush, color: "text-warning" },
  { key: "selfCare", icon: HandHeart, color: "text-error" },
  { key: "nature", icon: TreePine, color: "text-success" },
  { key: "joy", icon: Music, color: "text-brand" },
] as const;

const ACTIVITIES: Record<string, string[]> = {
  physical: [
    "Take a 10-minute walk around the block",
    "Do 5 minutes of gentle stretching",
    "Dance to one song you like",
    "Do 10 push-ups or sit-ups",
    "Walk up and down the stairs twice",
  ],
  social: [
    "Send a short message to someone you trust",
    "Call a friend for 5 minutes",
    "Say thank you to someone today",
    "Compliment a stranger or colleague",
    "Write a note to someone you appreciate",
  ],
  creative: [
    "Doodle or sketch for 5 minutes",
    "Write 3 sentences about your day",
    "Take a photo of something beautiful",
    "Rearrange something on your desk or shelf",
    "Cook or prepare a simple snack mindfully",
  ],
  selfCare: [
    "Take a warm shower and be present in it",
    "Drink a full glass of water slowly",
    "Sit quietly with a warm drink for 5 minutes",
    "Tidy one small area of your space",
    "Apply lotion or do a 2-minute skincare step",
  ],
  nature: [
    "Step outside and take 10 deep breaths",
    "Watch the sky for 3 minutes",
    "Touch a plant, tree, or grass mindfully",
    "Open a window and listen to outside sounds",
    "Walk barefoot on grass or a cool floor",
  ],
  joy: [
    "Listen to a song that lifts your mood",
    "Watch a 5-minute funny video",
    "Look at photos that make you smile",
    "Hum or whistle a tune you enjoy",
    "Play a quick game on your phone",
  ],
};

const TIME_SLOTS = [
  { key: "morning", emoji: "🌅", label: "This morning" },
  { key: "afternoon", emoji: "☀️", label: "This afternoon" },
  { key: "evening", emoji: "🌆", label: "This evening" },
  { key: "now", emoji: "⚡", label: "Right now" },
  { key: "tomorrow", emoji: "📅", label: "Tomorrow" },
];

const STEPS: Step[] = ["energy", "category", "activity", "schedule", "barriers", "commit"];

export default function BehaviouralActivation({ onComplete }: BehaviouralActivationProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>("energy");
  const [energyLevel, setEnergyLevel] = useState(3);
  const [category, setCategory] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [customActivity, setCustomActivity] = useState("");
  const [when, setWhen] = useState<string | null>(null);
  const [barrier, setBarrier] = useState("");
  const [copingPlan, setCopingPlan] = useState("");

  const stepIndex = STEPS.indexOf(step);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  const goNext = () => {
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  };

  const goBack = () => {
    const idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
  };

  // Filter activities by energy: low energy → first 2-3, high energy → all
  const availableActivities = category
    ? ACTIVITIES[category]?.slice(0, energyLevel <= 2 ? 3 : 5) ?? []
    : [];

  const handleCommit = () => {
    onComplete({
      energyLevel,
      category: category ?? "",
      activity: activity ?? customActivity,
      when: when ?? "",
      barrier,
      copingPlan,
    });
  };

  return (
    <div className="flex flex-col gap-4 py-4">
      {/* Progress bar */}
      <div className="relative h-1.5 w-full rounded-full bg-light-bg-secondary dark:bg-dark-bg overflow-hidden">
        <motion.div
          className="absolute left-0 top-0 h-full rounded-full bg-brand"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      <p className="text-center text-xs text-light-text-secondary dark:text-dark-text-secondary">
        {t("cbt.wizard.stepOf", { current: stepIndex + 1, total: STEPS.length })}
      </p>

      <AnimatePresence mode="wait">
        {/* ── Step 1: Energy Level ── */}
        {step === "energy" && (
          <motion.div key="energy" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card variant="elevated">
              <div className="text-center">
                <span className="text-4xl block mb-3">
                  {energyLevel <= 2 ? "🔋" : energyLevel <= 3 ? "⚡" : "💪"}
                </span>
                <h3 className="text-base font-semibold">
                  {t("cbt.activation.energyTitle", { defaultValue: "How's your energy right now?" })}
                </h3>
                <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary leading-6">
                  {t("cbt.activation.energyHint", { defaultValue: "Be honest — we'll match activities to your actual energy level. There's no wrong answer." })}
                </p>
              </div>

              <div className="mt-6 flex justify-center gap-3">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setEnergyLevel(v)}
                    className={`w-12 h-12 rounded-full text-sm font-bold transition-all duration-200 ${
                      v === energyLevel
                        ? "bg-brand text-white scale-110 shadow-md"
                        : v <= energyLevel
                          ? "bg-brand/20 text-brand"
                          : "bg-light-bg-secondary dark:bg-dark-bg text-light-text-secondary dark:text-dark-text-secondary"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-light-text-secondary dark:text-dark-text-secondary px-2">
                <span>{t("cbt.activation.veryLow", { defaultValue: "Very low" })}</span>
                <span>{t("cbt.activation.veryHigh", { defaultValue: "Very high" })}</span>
              </div>

              <p className="mt-4 text-center text-sm font-medium text-brand">
                {energyLevel <= 2
                  ? t("cbt.activation.lowEnergy", { defaultValue: "That's okay. We'll find something gentle and doable." })
                  : energyLevel <= 3
                    ? t("cbt.activation.midEnergy", { defaultValue: "Moderate energy — lots of good options for you." })
                    : t("cbt.activation.highEnergy", { defaultValue: "Great energy! Let's channel it into something meaningful." })
                }
              </p>
            </Card>
          </motion.div>
        )}

        {/* ── Step 2: Category ── */}
        {step === "category" && (
          <motion.div key="category" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card variant="elevated">
              <h3 className="text-base font-semibold text-center">
                {t("cbt.activation.categoryTitle", { defaultValue: "What type of activity feels most doable?" })}
              </h3>
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary text-center leading-6">
                {t("cbt.activation.categoryHint", { defaultValue: "Pick the area that feels least intimidating right now." })}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {CATEGORIES.map(({ key, icon: Icon, color }, i) => (
                  <motion.button
                    key={key}
                    type="button"
                    onClick={() => { setCategory(key); setActivity(null); }}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`rounded-card border-2 p-4 text-left transition-all duration-200 ${
                      category === key
                        ? "border-brand/50 bg-brand/8 shadow-sm scale-[1.02]"
                        : "border-transparent bg-light-bg-secondary dark:bg-dark-bg hover:border-brand/20 hover:bg-brand/5"
                    }`}
                  >
                    <Icon size={22} className={`mb-2 ${category === key ? "text-brand" : color}`} />
                    <p className="text-sm font-semibold">
                      {t(`cbt.activation.categories.${key}`, { defaultValue: key })}
                    </p>
                  </motion.button>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* ── Step 3: Pick Activity ── */}
        {step === "activity" && (
          <motion.div key="activity" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card variant="elevated">
              <h3 className="text-base font-semibold text-center">
                {t("cbt.activation.activityTitle", { defaultValue: "Pick one that feels possible right now" })}
              </h3>
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary text-center leading-6">
                {energyLevel <= 2
                  ? t("cbt.activation.activityHintLow", { defaultValue: "We've kept it gentle — any of these work even on a hard day." })
                  : t("cbt.activation.activityHintNormal", { defaultValue: "Each one takes under 10 minutes. Choose what resonates." })
                }
              </p>

              <div className="mt-5 space-y-2">
                {availableActivities.map((act, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    onClick={() => { setActivity(act); setCustomActivity(""); }}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className={`w-full rounded-btn border-2 px-4 py-3 text-left text-sm transition-all duration-200 flex items-center gap-3 ${
                      activity === act
                        ? "border-brand/50 bg-brand/8"
                        : "border-transparent bg-light-bg-secondary dark:bg-dark-bg hover:border-brand/20"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      activity === act ? "border-brand bg-brand" : "border-light-text-secondary/30 dark:border-dark-text-secondary/30"
                    }`}>
                      {activity === act && <Check size={12} className="text-white" />}
                    </div>
                    <span>{act}</span>
                  </motion.button>
                ))}
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary mb-2">
                  {t("cbt.activation.customLabel", { defaultValue: "Or write your own:" })}
                </p>
                <input
                  value={customActivity}
                  onChange={(e) => { setCustomActivity(e.target.value); setActivity(null); }}
                  placeholder={t("cbt.activation.customPlaceholder", { defaultValue: "Something small and specific..." })}
                  className="w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
                />
              </div>
            </Card>
          </motion.div>
        )}

        {/* ── Step 4: Schedule ── */}
        {step === "schedule" && (
          <motion.div key="schedule" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card variant="elevated">
              <h3 className="text-base font-semibold text-center">
                {t("cbt.activation.scheduleTitle", { defaultValue: "When will you do this?" })}
              </h3>
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary text-center leading-6">
                {t("cbt.activation.scheduleHint", { defaultValue: "Choosing a specific time makes it 2-3× more likely you'll follow through." })}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {TIME_SLOTS.map(({ key, emoji, label }, i) => (
                  <motion.button
                    key={key}
                    type="button"
                    onClick={() => setWhen(label)}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className={`rounded-card border-2 p-4 text-center transition-all duration-200 ${
                      when === label
                        ? "border-brand/50 bg-brand/8 scale-[1.03]"
                        : "border-transparent bg-light-bg-secondary dark:bg-dark-bg hover:border-brand/20"
                    }`}
                  >
                    <span className="text-2xl block">{emoji}</span>
                    <span className="text-sm font-medium block mt-2">{label}</span>
                  </motion.button>
                ))}
              </div>
            </Card>
          </motion.div>
        )}

        {/* ── Step 5: Barriers & Coping ── */}
        {step === "barriers" && (
          <motion.div key="barriers" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Card variant="elevated">
              <h3 className="text-base font-semibold text-center">
                {t("cbt.activation.barrierTitle", { defaultValue: "What might get in the way?" })}
              </h3>
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary text-center leading-6">
                {t("cbt.activation.barrierHint", { defaultValue: "Naming a barrier in advance gives you power over it." })}
              </p>

              <textarea
                value={barrier}
                onChange={(e) => setBarrier(e.target.value)}
                rows={2}
                placeholder={t("cbt.activation.barrierPlaceholder", { defaultValue: "e.g. I'll feel too tired, I'll forget, I'll talk myself out of it..." })}
                className="mt-4 w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-sm outline-none resize-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
              />

              <h3 className="mt-6 text-base font-semibold text-center">
                {t("cbt.activation.copingTitle", { defaultValue: "What's your plan if that happens?" })}
              </h3>
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary text-center leading-6">
                {t("cbt.activation.copingHint", { defaultValue: "Even a tiny backup plan helps. \"If I feel tired, I'll do just 2 minutes instead.\"" })}
              </p>

              <textarea
                value={copingPlan}
                onChange={(e) => setCopingPlan(e.target.value)}
                rows={2}
                placeholder={t("cbt.activation.copingPlaceholder", { defaultValue: "If [barrier], then I will [smaller version or workaround]..." })}
                className="mt-4 w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-sm outline-none resize-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
              />
            </Card>
          </motion.div>
        )}

        {/* ── Step 6: Commitment Card ── */}
        {step === "commit" && (
          <motion.div key="commit" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <Card variant="elevated" className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-brand/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />

              <div className="text-center mb-4">
                <Sparkles size={24} className="text-brand mx-auto mb-2" />
                <h3 className="text-lg font-semibold gradient-text">
                  {t("cbt.activation.commitTitle", { defaultValue: "Your activation plan" })}
                </h3>
              </div>

              <div className="space-y-3">
                <div className="rounded-btn bg-light-bg-secondary p-3 dark:bg-dark-bg">
                  <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">
                    {t("cbt.activation.commitActivity", { defaultValue: "Activity" })}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{activity || customActivity}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-btn bg-light-bg-secondary p-3 dark:bg-dark-bg">
                    <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">
                      {t("cbt.activation.commitWhen", { defaultValue: "When" })}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{when}</p>
                  </div>
                  <div className="rounded-btn bg-light-bg-secondary p-3 dark:bg-dark-bg">
                    <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary uppercase tracking-wider">
                      {t("cbt.activation.commitEnergy", { defaultValue: "Energy" })}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{energyLevel}/5</p>
                  </div>
                </div>

                {barrier && (
                  <div className="rounded-btn bg-warning/8 border border-warning/20 p-3">
                    <p className="text-xs font-medium text-warning uppercase tracking-wider">
                      {t("cbt.activation.commitBarrier", { defaultValue: "Possible barrier" })}
                    </p>
                    <p className="mt-1 text-sm">{barrier}</p>
                  </div>
                )}

                {copingPlan && (
                  <div className="rounded-btn bg-success/8 border border-success/20 p-3">
                    <p className="text-xs font-medium text-success uppercase tracking-wider">
                      {t("cbt.activation.commitCoping", { defaultValue: "If-then plan" })}
                    </p>
                    <p className="mt-1 text-sm">{copingPlan}</p>
                  </div>
                )}
              </div>

              <p className="mt-5 text-center text-sm italic text-light-text-secondary dark:text-dark-text-secondary">
                {t("cbt.activation.commitQuote", { defaultValue: "\"Action isn't the opposite of rest — it's a form of self-respect.\"" })}
              </p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex gap-3 mt-2">
        {stepIndex > 0 && (
          <Button title={t("cbt.wizard.previous")} onClick={goBack} variant="secondary" className="flex-1" />
        )}
        {step === "commit" ? (
          <Button
            title={t("cbt.activation.commitButton", { defaultValue: "I commit to this" })}
            onClick={handleCommit}
            className="flex-1"
            disabled={!(activity || customActivity.trim()) || !when}
          />
        ) : (
          <Button
            title={t("cbt.wizard.next")}
            onClick={goNext}
            className="flex-1"
            disabled={
              (step === "category" && !category) ||
              (step === "activity" && !activity && !customActivity.trim()) ||
              (step === "schedule" && !when)
            }
          />
        )}
      </div>
    </div>
  );
}
