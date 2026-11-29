import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import { AuroraBackdrop } from "@/components/koumei";
import { CONTENT_MOTION } from "@/lib/motion";

const NotFound: React.FC = () => {
  const [t] = useTranslation();
  const reducedMotion = useReducedMotion();

  return (
    <div className="km-page-404 relative flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-[var(--bg)] px-4 py-12 text-center text-[var(--fg)]">
      <AuroraBackdrop />
      <div className="km-glass relative z-10 flex w-full max-w-md flex-col items-center gap-4 px-8 py-10">
        <motion.div
          initial={reducedMotion ? false : CONTENT_MOTION.item.initial}
          animate={CONTENT_MOTION.item.animate}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { ...CONTENT_MOTION.transition, delay: 0.04 }
          }
        >
          <span className="km-display-num text-[64px] leading-none text-[var(--fg)]">
            404
          </span>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : CONTENT_MOTION.item.initial}
          animate={CONTENT_MOTION.item.animate}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { ...CONTENT_MOTION.transition, delay: 0.08 }
          }
        >
          <p className="text-[14px] text-[var(--fg-muted)]">
            {t("page_not_found")}
          </p>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : CONTENT_MOTION.item.initial}
          animate={CONTENT_MOTION.item.animate}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { ...CONTENT_MOTION.transition, delay: 0.12 }
          }
          className="mt-2"
        >
          <Link
            to="/"
            className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--accent-fg)] shadow-xs transition-[filter,background-color] hover:brightness-95"
          >
            {t("go_to_home")}
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default NotFound;
