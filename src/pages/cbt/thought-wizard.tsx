import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Check } from "lucide-react";

interface ThoughtWizardProps {
  onComplete: (data: ThoughtRecordData) => void;
}

export interface ThoughtRecordData {
  situation: string;
  thought: string;
  evidenceFor: string;
  evidenceAgainst: string;
  balanced: string;
  beliefRating: number;
}

const TOTAL_STEPS = 6;

export default function ThoughtWizard({ onComplete }: ThoughtWizardProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<ThoughtRecordData>({
    situation: "",
    thought: "",
    evidenceFor: "",
    evidenceAgainst: "",
    balanced: "",
    beliefRating: 50,
  });

  const steps = [
    { key: "situation" as const, label: t("cbt.wizard.situation"), hint: t("cbt.wizard.situationHint") },
    { key: "thought" as const, label: t("cbt.wizard.thought"), hint: t("cbt.wizard.thoughtHint") },
    { key: "evidenceFor" as const, label: t("cbt.wizard.evidenceFor"), hint: t("cbt.wizard.evidenceForHint") },
    { key: "evidenceAgainst" as const, label: t("cbt.wizard.evidenceAgainst"), hint: t("cbt.wizard.evidenceAgainstHint") },
    { key: "balanced" as const, label: t("cbt.wizard.balanced"), hint: t("cbt.wizard.balancedHint") },
    { key: "beliefRating" as const, label: t("cbt.wizard.reRate"), hint: "" },
  ];

  const currentStep = steps[step];
  const isTextStep = step < 5;
  const canNext = isTextStep ? data[currentStep.key as keyof Omit<ThoughtRecordData, "beliefRating">]?.toString().trim() !== "" : true;

  const handleTextChange = (value: string) => {
    setData((prev) => ({ ...prev, [currentStep.key]: value }));
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
    } else {
      onComplete(data);
    }
  };

  return (
    <div className="flex flex-col gap-5 py-4">
      {/* Step indicators */}
      <div className="flex items-center justify-center gap-2">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`wizard-step w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
              i === step ? "active" : i < step ? "completed" : "bg-light-bg-secondary dark:bg-dark-bg text-light-text-secondary dark:text-dark-text-secondary"
            }`}
          >
            {i < step ? <Check size={14} /> : i + 1}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-light-text-secondary dark:text-dark-text-secondary">
        {t("cbt.wizard.stepOf", { current: step + 1, total: TOTAL_STEPS })}
      </p>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
        >
          <Card variant="elevated">
            <h3 className="text-base font-semibold">{currentStep.label}</h3>
            {currentStep.hint && (
              <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary leading-6">
                {currentStep.hint}
              </p>
            )}

            {isTextStep ? (
              <textarea
                value={data[currentStep.key as keyof Omit<ThoughtRecordData, "beliefRating">] as string}
                onChange={(e) => handleTextChange(e.target.value)}
                rows={4}
                className="mt-4 w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-base outline-none resize-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
                placeholder="..."
              />
            ) : (
              <div className="mt-6">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={data.beliefRating}
                  onChange={(e) => setData((prev) => ({ ...prev, beliefRating: Number(e.target.value) }))}
                  className="w-full accent-brand"
                />
                <div className="flex justify-between text-sm text-light-text-secondary dark:text-dark-text-secondary mt-2">
                  <span>0%</span>
                  <span className="font-semibold text-brand text-lg">{data.beliefRating}%</span>
                  <span>100%</span>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 0 && (
          <Button
            title={t("cbt.wizard.previous")}
            onClick={() => setStep(step - 1)}
            variant="secondary"
            className="flex-1"
          />
        )}
        <Button
          title={step === TOTAL_STEPS - 1 ? t("cbt.wizard.finish") : t("cbt.wizard.next")}
          onClick={handleNext}
          disabled={!canNext}
          className="flex-1"
        />
      </div>
    </div>
  );
}
