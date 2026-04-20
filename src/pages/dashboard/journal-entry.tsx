import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { fetchJournalEntry, valenceToMood, type JournalEntryData } from "@/lib/mindeaseService";
import { useAuthStore } from "@/stores/authStore";
import { logger } from "@/lib/logger";

export default function JournalEntryScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const [entry, setEntry] = useState<JournalEntryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntry = useCallback(async () => {
    if (!user?.id || !id) return;
    try {
      setIsLoading(true);
      setError(null);
      setEntry(await fetchJournalEntry(user.id, id));
    } catch (err) {
      logger.error("Failed to load journal entry", err);
      setError(t("common.error"));
    } finally {
      setIsLoading(false);
    }
  }, [id, t, user?.id]);

  useEffect(() => {
    loadEntry();
  }, [loadEntry]);

  const axes = entry
    ? [
        ["journal.axes.valence", entry.score_valence],
        ["journal.axes.arousal", entry.score_arousal],
        ["journal.axes.coping", entry.score_coping],
        ["journal.axes.social", entry.score_social],
        ["journal.axes.risk", entry.score_risk],
      ]
    : [];

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-5 py-8 lg:px-10">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-5 flex items-center gap-2 text-sm text-light-text-secondary dark:text-dark-text-secondary"
      >
        <ArrowLeft size={18} />
        {t("common.back")}
      </button>

      {isLoading && <Card><p>{t("common.loading")}</p></Card>}
      {error && (
        <Card variant="outlined" className="border-warning/40">
          <p className="text-warning">{error}</p>
          <Button title={t("common.retry")} onClick={loadEntry} variant="ghost" className="mt-2 px-0" />
        </Card>
      )}
      {!isLoading && !error && !entry && (
        <Card>
          <p className="text-light-text-secondary dark:text-dark-text-secondary">{t("journal.empty")}</p>
        </Card>
      )}
      {entry && (
        <div className="grid gap-5">
          <Card variant="elevated">
            <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
              {new Date(entry.created_at).toLocaleString()}
            </p>
            <h1 className="mt-3 text-[22px] font-medium">
              {t("timeline.moodValue", { value: valenceToMood(entry.score_valence) ?? "-" })}
            </h1>
            <p className="mt-5 whitespace-pre-wrap leading-8 text-light-text-secondary dark:text-dark-text-secondary">
              {entry.text || t("journal.moodTab")}
            </p>
          </Card>

          <Card>
            <h2 className="text-base font-medium">{t("home.driftLabel")}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {axes.map(([label, value]) => (
                <div key={label as string} className="rounded-btn bg-light-bg-secondary p-3 dark:bg-dark-bg">
                  <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">{t(label as string)}</p>
                  <p className="mt-1 text-lg font-medium">{typeof value === "number" ? value.toFixed(2) : "-"}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
