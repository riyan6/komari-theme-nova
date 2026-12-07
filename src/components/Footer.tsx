import React from "react";
import { useTranslation } from "react-i18next";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { utc } from "@/lib/noise-format";

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const { updatedAt } = useNoiseProbe();
  const { themeSettings } = usePublicInfo();
  const customFooterHtml =
    typeof themeSettings.customFooterHtml === "string"
      ? themeSettings.customFooterHtml
      : "";

  return (
    <footer className="relative z-10 mt-auto w-full border-t border-[var(--border)] py-4 text-[12px] text-[var(--fg-subtle)]">
      <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-4 px-4 sm:px-8">
        {customFooterHtml ? (
          <div
            dangerouslySetInnerHTML={{ __html: customFooterHtml }}
            className="custom-footer-content"
          />
        ) : (
          <span>Powered by Komari Monitor.</span>
        )}

        <div>
          <span>
            {t("status.synced_at")}{" "}
            <time className="km-num font-medium text-[var(--fg-muted)]">
              {utc(updatedAt)}
            </time>{" "}
            UTC
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
