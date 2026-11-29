import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AnimatedNumberProps {
  value: string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  className,
}) => {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <span className={cn("inline-block", className)}>{value}</span>;
  }

  return (
    <motion.span
      key={value}
      initial={{ opacity: 0.72, y: 2 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className={cn("inline-block", className)}
    >
      {value}
    </motion.span>
  );
};
