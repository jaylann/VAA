"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";

interface Props {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
}

export function StatCounter({
  value,
  prefix,
  suffix,
  duration = 1.4,
  format,
  className,
}: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const motion = useMotionValue(0);
  const display = useTransform(motion, (latest) => {
    if (format) return format(latest);
    return Math.round(latest).toString();
  });
  const [text, setText] = useState<string>(() =>
    format ? format(reduce ? value : 0) : (reduce ? value : 0).toString(),
  );

  useEffect(() => {
    const unsub = display.on("change", (v) => setText(v));
    return () => unsub();
  }, [display]);

  useEffect(() => {
    if (reduce) {
      motion.set(value);
      return;
    }
    if (!inView) return;
    const controls = animate(motion, value, {
      duration,
      ease: [0.2, 0.7, 0.2, 1],
    });
    return () => controls.stop();
  }, [inView, value, duration, motion, reduce]);

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`.trim()}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

export default StatCounter;
