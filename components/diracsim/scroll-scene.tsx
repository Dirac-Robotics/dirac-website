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
        <picture>
          <source
            media="(max-width: 620px) and (max-aspect-ratio: 3/4)"
            srcSet="/media/dirac-material-hero-phone-720-v1.webp 720w, /media/dirac-material-hero-phone-1440-v1.webp 1440w, /media/dirac-material-hero-phone-1620-v1.webp 1620w"
            sizes="75vh"
          />
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
            className="scene-photograph"
          />
        </picture>
      </motion.div>
      <div className="scene-shade" aria-hidden="true" />
      {children}
    </section>
  );
}
