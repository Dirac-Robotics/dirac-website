"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

export function ScrollScene({
  children,
  image,
  labelledBy,
}: {
  children: ReactNode;
  image: string;
  labelledBy: string;
}) {
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);

  return (
    <section ref={section} className="scroll-scene mission-scene" aria-labelledby={labelledBy}>
      <motion.div className="scene-artwork" style={reduceMotion ? undefined : { y, scale }} aria-hidden="true">
        <Image
          src={image}
          alt=""
          fill
          preload
          quality={95}
          sizes="(max-aspect-ratio: 16/9) 178vh, 100vw"
          className="scene-photograph"
        />
      </motion.div>
      <div className="scene-shade" aria-hidden="true" />
      {children}
    </section>
  );
}
