import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { generateAlias } from "@/lib/constants";
import { SUPPORTED_LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { deleteUserData, exportUserData } from "@/lib/mindeaseService";
import { logger } from "@/lib/logger";
import { useAuthStore } from "@/stores/authStore";

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { user, setAlias, setLanguage, signOut } = useAuthStore();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleLanguage = async (language: LanguageCode) => {
    await setLanguage(language);
    await i18n.changeLanguage(language);
  };

  const handleAlias = async () => {
    await setAlias(generateAlias());
  };

  const handleExport = async () => {
    if (!user?.id) return;
    try {
      setIsExporting(true);
      setMessage(null);
      const data = await exportUserData(user.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "mindease-export.json";
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(t("common.done"));
    } catch (err) {
      logger.error("Failed to export data", err);
      setMessage(t("common.error"));
    } finally {
      setIsExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!user?.id) return;
    const confirmed = window.confirm(t("settings.deleteConfirm"));
    if (!confirmed) return;
    try {
      setIsDeleting(true);
      await deleteUserData(user.id);
      await signOut();
    } catch (err) {
      logger.error("Failed to delete user data", err);
      setMessage(t("common.error"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-4xl px-5 py-8 lg:px-10">
      <h1 className="text-[22px] font-medium">{t("settings.title")}</h1>

      <div className="mt-6 grid gap-5">
        <Card>
          <h2 className="text-base font-medium">{t("settings.language")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {SUPPORTED_LANGUAGES.map((language) => (
              <button
                key={language.code}
                type="button"
                onClick={() => handleLanguage(language.code)}
                className={`rounded-full px-3 py-2 text-sm font-medium ${
                  user?.language === language.code
                    ? "bg-brand text-white"
                    : "bg-light-bg-secondary text-light-text-secondary dark:bg-dark-bg dark:text-dark-text-secondary"
                }`}
              >
                {language.nativeLabel}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-medium">{t("settings.alias")}</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xl font-medium">{user?.alias}</p>
            <Button title={t("settings.regenerateAlias")} onClick={handleAlias} variant="secondary" />
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-medium">{t("settings.privacy")}</h2>
          <p className="mt-3 leading-7 text-light-text-secondary dark:text-dark-text-secondary">
            {t("settings.privacyBody")}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Button
              title={isExporting ? t("journal.submitting") : t("settings.exportData")}
              onClick={handleExport}
              loading={isExporting}
              variant="secondary"
              className="w-full"
            >
              <Download size={16} />
            </Button>
            <button
              type="button"
              onClick={handleAlias}
              className="hidden items-center justify-center gap-2 rounded-btn border border-light-text-secondary/20 px-4 py-3 text-sm font-medium sm:flex dark:border-dark-text-secondary/20"
            >
              <RefreshCw size={16} />
              {t("settings.regenerateAlias")}
            </button>
          </div>
          {message && <p className="mt-3 text-sm text-warning">{message}</p>}
        </Card>

        <Card variant="outlined" className="border-warning/30">
          <h2 className="text-base font-medium text-warning">{t("settings.deleteAll")}</h2>
          <p className="mt-2 leading-7 text-light-text-secondary dark:text-dark-text-secondary">
            {t("settings.deleteConfirm")}
          </p>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="mt-4 inline-flex items-center gap-2 rounded-btn bg-warning px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
          >
            <Trash2 size={16} />
            {isDeleting ? t("journal.submitting") : t("settings.deleteAll")}
          </button>
        </Card>

        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          {t("settings.version", { version: "0.1.0" })}
        </p>
      </div>
    </div>
  );
}
