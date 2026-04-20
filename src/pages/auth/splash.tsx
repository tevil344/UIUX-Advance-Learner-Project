import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";

export default function SplashScreen() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [selectedLang, setSelectedLang] = useState<LanguageCode>("en");

  const handleLanguageSelect = (code: LanguageCode) => {
    setSelectedLang(code);
    i18n.changeLanguage(code);
  };

  const handleGetStarted = () => {
    navigate("/auth/alias");
  };

  return (
    <div className="flex flex-col min-h-screen bg-light-bg dark:bg-dark-bg p-6 pb-8">
      <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full">
        {/* Top section — branding */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="flex flex-col items-center mt-16"
        >
          {/* Logo mark */}
          <div className="w-20 h-20 rounded-[24px] bg-brand/10 flex items-center justify-center mb-6">
            <span className="text-[40px]">🌿</span>
          </div>

          <h1 className="text-[32px] font-medium text-light-text dark:text-dark-text tracking-tight">
            MindEase
          </h1>
          <p className="text-base text-light-text-secondary dark:text-dark-text-secondary mt-2 text-center">
            {t("splash.tagline")}
          </p>
        </motion.div>

        {/* Middle section — language selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-12"
        >
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary text-center mb-4">
            {t("splash.chooseLanguage")}
          </p>

          <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide px-2">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleLanguageSelect(lang.code)}
                className={`flex-none px-4 py-2.5 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  selectedLang === lang.code
                    ? "bg-brand text-white"
                    : "bg-white dark:bg-dark-card text-light-text dark:text-dark-text"
                }`}
              >
                <span className="text-[14px] font-medium">
                  {lang.nativeLabel}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Bottom section — CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-auto pt-8 flex flex-col"
        >
          <Button
            title={t("splash.getStarted")}
            onClick={handleGetStarted}
            size="lg"
            className="w-full"
          />

          <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary text-center mt-4 px-8 leading-5">
            {t("splash.anonymousNote")}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
