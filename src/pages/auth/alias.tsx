import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { generateAliasSet } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/stores/authStore";
import { logger } from "@/lib/logger";
import type { LanguageCode } from "@/lib/i18n";

export default function AliasScreen() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { signInAnonymously, completeOnboarding } = useAuthStore();
  const [aliases, setAliases] = useState<string[]>(() => generateAliasSet(3));
  const [selected, setSelected] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRefresh = useCallback(() => {
    setAliases(generateAliasSet(3));
    setSelected(null);
  }, []);

  const handleSelect = useCallback((alias: string) => {
    setSelected(alias);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!selected) return;
    setIsLoading(true);

    const language = (i18n.language || "en") as LanguageCode;

    try {
      await signInAnonymously(selected, language);
      completeOnboarding();
      navigate("/dashboard");
    } catch (e) {
      logger.error("Alias confirmation failed", e);
      setIsLoading(false);
    }
  }, [selected, i18n.language, navigate, signInAnonymously, completeOnboarding]);

  return (
    <div className="flex flex-col min-h-screen bg-light-bg dark:bg-dark-bg p-6 pb-8">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full justify-between">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-light-text dark:text-dark-text mt-8">
            {t("alias.title")}
          </h1>
          <p className="text-base text-light-text-secondary dark:text-dark-text-secondary mt-2 leading-relaxed">
            {t("alias.subtitle")}
          </p>
        </motion.div>

        {/* Alias options */}
        <div className="flex-1 flex flex-col justify-center gap-3 my-8">
          {aliases.map((alias, index) => (
            <motion.div
              key={alias}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
            >
              <button 
                onClick={() => handleSelect(alias)}
                className="w-full text-left focus:outline-none cursor-pointer"
              >
                <Card
                  variant={selected === alias ? "elevated" : "default"}
                  className={`transition-colors ${
                    selected === alias
                      ? "border-2 border-brand"
                      : "border-2 border-transparent"
                  }`}
                >
                  <div className="flex flex-row items-center">
                    {/* Selection indicator */}
                    <div
                      className={`w-5 h-5 rounded-full border-2 mr-4 flex items-center justify-center ${
                        selected === alias
                          ? "border-brand bg-brand"
                          : "border-light-text-secondary/30 dark:border-dark-text-secondary/30"
                      }`}
                    >
                      {selected === alias && (
                        <div className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </div>

                    <span className="text-xl font-medium text-light-text dark:text-dark-text">
                      {alias}
                    </span>
                  </div>
                </Card>
              </button>
            </motion.div>
          ))}

          {/* Refresh button */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}
          >
            <button
              onClick={handleRefresh}
              className="flex flex-row items-center justify-center mt-2 py-3 w-full cursor-pointer hover:bg-brand/5 rounded-full transition-colors"
            >
              <RefreshCw size={18} className="mr-2 text-brand" />
              <span className="text-base text-brand font-medium">
                {t("alias.refresh")}
              </span>
            </button>
          </motion.div>
        </div>

        {/* Confirm button */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-auto"
        >
          <Button
            title={t("alias.confirm")}
            onClick={handleConfirm}
            size="lg"
            className="w-full"
            disabled={!selected}
            loading={isLoading}
          />
        </motion.div>
      </div>
    </div>
  );
}
