"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { EarlyAccessButton } from "@/components/diracsim/launch-shell";
import { materialImage, materialSpecimens } from "@/components/diracsim/material-scene-data";

export function SunflowerSection() {
  const artwork = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = artwork.current;
    if (!root) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let generation = 0;
    let controller: AbortController | undefined;
    let requested = false;
    let release: (() => void) | undefined;

    // The page and static artwork work without WebGL or JavaScript. Wait until
    // the section is visible so its full textures don't compete with the hero.
    async function activate() {
      if (preference.matches || requested || disposed) return;
      requested = true;
      const current = ++generation;
      const requestController = new AbortController();
      controller = requestController;
      try {
        const { createMaterialScene } = await import("@/components/diracsim/material-scene-renderer");
        if (disposed || preference.matches || current !== generation) return;
        const cleanup = await createMaterialScene(root!, requestController.signal);
        if (disposed || preference.matches || current !== generation) cleanup();
        else release = cleanup;
      } catch {
        // Keep the same static composition when WebGL or an asset is unavailable.
        if (current === generation && !disposed) delete root!.dataset.animated;
      }
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void activate();
    }, { rootMargin: "0px" });
    observer.observe(root);
    const onPreference = () => {
      generation++;
      controller?.abort();
      release?.();
      release = undefined;
      requested = false;
      if (!preference.matches) void activate();
    };
    preference.addEventListener("change", onPreference);
    return () => {
      disposed = true;
      controller?.abort();
      observer.disconnect();
      preference.removeEventListener("change", onPreference);
      release?.();
    };
  }, []);

  return (
    <div className="sunflower-journey">
      <section id="sunflower" className="sunflower-section" aria-labelledby="sunflower-title">
        <div ref={artwork} className="material-studies" aria-hidden="true">
          {materialSpecimens.map(specimen => (
            <div key={specimen.id} className={`material-study specimen-${specimen.id}`} data-specimen={specimen.id}>
              <Image
                src={materialImage(specimen.name)}
                alt=""
                width={1536}
                height={1536}
                quality={95}
                sizes="(max-width: 620px) 230px, (max-width: 1100px) 380px, 570px"
              />
            </div>
          ))}
        </div>
        <div className="sunflower-content">
          <h2 id="sunflower-title">Sunflower 0.1</h2>
          <p>Turn videos, CAD, and robot data into simulations you can download and train in.</p>
          <div className="sunflower-access">
            <EarlyAccessButton>Join for early access</EarlyAccessButton>
          </div>
        </div>
      </section>
    </div>
  );
}
