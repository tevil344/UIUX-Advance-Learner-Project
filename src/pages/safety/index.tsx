import { Link } from "react-router-dom";
import { ArrowLeft, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/Card";
import { HELPLINES } from "@/lib/constants";

export default function SafetyCheckinScreen() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-8 lg:px-10">
      <Link to="/dashboard" className="mb-5 flex items-center gap-2 text-sm text-light-text-secondary dark:text-dark-text-secondary">
        <ArrowLeft size={18} />
        {t("common.back")}
      </Link>

      <Card variant="elevated" className="border border-success/20">
        <h1 className="text-[22px] font-medium">{t("safety.title")}</h1>
        <p className="mt-4 leading-8 text-light-text-secondary dark:text-dark-text-secondary">
          {t("safety.body")}
        </p>
        <div className="mt-6 grid gap-3">
          {HELPLINES.map((helpline) => (
            <a
              key={helpline.number}
              href={`tel:${helpline.number}`}
              className="flex items-center justify-between rounded-card bg-success/10 p-4 text-success"
            >
              <span>
                <span className="block font-medium">{helpline.name}</span>
                <span className="mt-1 block text-sm">{helpline.available}</span>
              </span>
              <span className="flex items-center gap-2 font-medium">
                <Phone size={18} />
                {helpline.number}
              </span>
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}
