"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 620px), (max-width: 900px) and (pointer: coarse)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);

  return (
    <section ref={section} className="scroll-scene mission-scene" aria-labelledby={labelledBy}>
      <motion.div className="scene-artwork" style={reduceMotion || compact ? { transform: "none" } : { y, scale }} aria-hidden="true">
        <picture>
          <source
            type="image/avif"
            media="(max-width: 620px) and (max-aspect-ratio: 3/4)"
            srcSet="/media/dirac-material-hero-phone-720-v2.avif 720w, /media/dirac-material-hero-phone-1080-v2.avif 1080w, /media/dirac-material-hero-phone-1620-v2.avif 1620w"
            sizes="75vh"
          />
          <source
            type="image/webp"
            media="(max-width: 620px) and (max-aspect-ratio: 3/4)"
            srcSet="/media/dirac-material-hero-phone-720-v1.webp 720w, /media/dirac-material-hero-phone-1440-v1.webp 1440w, /media/dirac-material-hero-phone-1620-v1.webp 1620w"
            sizes="75vh"
          />
          <source
            type="image/avif"
            srcSet="/media/dirac-material-hero-desktop-1440-v1.avif 1440w, /media/dirac-material-hero-desktop-1920-v1.avif 1920w, /media/dirac-material-hero-desktop-2560-v1.avif 2560w, /media/dirac-material-hero-desktop-3840-v1.avif 3840w"
            sizes="(max-aspect-ratio: 16/9) 178vh, 100vw"
          />
          <source
            type="image/webp"
            srcSet="/media/dirac-material-hero-desktop-1920-v1.webp 1920w, /media/dirac-material-hero-desktop-3840-v1.webp 3840w"
            sizes="(max-aspect-ratio: 16/9) 178vh, 100vw"
          />
          <Image
            src={image}
            alt=""
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
            placeholder="blur"
            blurDataURL="data:image/webp;base64,UklGRmgBAABXRUJQVlA4IFwBAABwCQCdASpAACQAPu1iqk+ppSOiMBVaqTAdiWgAy/2OQzILBAt52q+XO99KyWxEmuA7no2dFn1Fda0pY/bM7VmuyjVXaD/GTABk2yTvQw3K+US+gIAA/vh26AHYAuP+cwVY+sn0rCldUlJwGnu8BriTRJVjb/E5R+A3r7EijCSa85E2mPWBlL/Q3aVl7tC/344FavPZlPLuIKN5/GT5iLfe7lyVXxgMz8Y/5IfLcpy47XnCSOgvzQ8ZI6f2A4pDQ7P2htoa9IH55fk+1r7X/gos+lADf058Wn2HwpaV6bh5AFiMPOIb756Jr20e5lRKgyo9o+p4qUiqM0OSz5WEiHwSia6cZviChXc53h6VyEL9SpYnpi2t9Z8HdhXJ+Uh41gXTBMnmFCTV+YxtHwDDjBXFoTBo/0sOeYoliIiT8d6uWNnbZkH1MYiTdrZP3Mzok8sOS0R83GNQblgAAAA="
            className="scene-photograph"
          />
        </picture>
      </motion.div>
      <div className="scene-shade" aria-hidden="true" />
      {children}
    </section>
  );
}
