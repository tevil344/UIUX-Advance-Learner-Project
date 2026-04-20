import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  Layers, CloudLightning, Eye, Scale, Heart, Tag,
} from "lucide-react";

export interface DistortionResult {
  distortionKey: string;
  name: string;
  reframedThought: string;
}

interface DistortionDetectorProps {
  onComplete: (result: DistortionResult) => void;
}

const DISTORTIONS = [
  { key: "allOrNothing", icon: Layers },
  { key: "catastrophizing", icon: CloudLightning },
  { key: "mindReading", icon: Eye },
  { key: "shouldStatements", icon: Scale },
  { key: "emotionalReasoning", icon: Heart },
  { key: "labeling", icon: Tag },
] as const;

export default function DistortionDetector({ onComplete }: DistortionDetectorProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(null);
  const [reframed, setReframed] = useState("");
  const [showReframe, setShowReframe] = useState(false);

  const handleSelect = (key: string) => {
    setSelected(key);
    setShowReframe(true);
  };

  const selectedName = selected
    ? t(`cbt.distortions.${selected}.name`)
    : "";

  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="text-center">
        <h3 className="text-base font-semibold">{t("cbt.distortions.title")}</h3>
        <p className="mt-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
          {t("cbt.distortions.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {DISTORTIONS.map(({ key, icon: Icon }, i) => (
          <motion.button
            key={key}
            type="button"
            onClick={() => handleSelect(key)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className={`distortion-card text-left ${selected === key ? "selected" : ""}`}
          >
            <Icon size={20} className={`mb-2 ${selected === key ? "text-brand" : "text-light-text-secondary dark:text-dark-text-secondary"}`} />
            <p className="text-sm font-semibold">{t(`cbt.distortions.${key}.name`)}</p>
            <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary leading-5">
              {t(`cbt.distortions.${key}.description`)}
            </p>
          </motion.button>
        ))}
      </div>

      {showReframe && selected && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="elevated">
            <p className="text-sm font-medium text-brand">
              {t("cbt.distortions.selectedDistortion", { name: selectedName })}
            </p>
            <p className="mt-3 text-sm text-light-text-secondary dark:text-dark-text-secondary leading-6">
              {t("cbt.distortions.reflectPrompt")}
            </p>
            <textarea
              value={reframed}
              onChange={(e) => setReframed(e.target.value)}
              rows={3}
              className="mt-3 w-full rounded-btn bg-light-bg-secondary px-4 py-3 text-base outline-none resize-none focus:ring-2 focus:ring-brand/30 dark:bg-dark-bg"
              placeholder="..."
            />
            <Button
              title={t("cbt.complete")}
              onClick={() =>
                onComplete({
                  distortionKey: selected,
                  name: selectedName,
                  reframedThought: reframed.trim(),
                })
              }
              className="mt-4 w-full"
              disabled={!reframed.trim()}
            />
          </Card>
        </motion.div>
      )}
    </div>
  );
}
