"use client";

import { useEffect, useId, useRef } from "react";

/** A shallow capsule lens. Text is outside the filtered surface and stays sharp. */
export function GlassLens() {
  const id = `glass-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const surface = useRef<HTMLSpanElement>(null);
  const filter = useRef<SVGFilterElement>(null);
  const map = useRef<SVGFEImageElement>(null);

  useEffect(() => {
    const element = surface.current;
    // WebKit/Firefox can accept the syntax without rendering an SVG backdrop.
    // Keep their CSS frosted surface instead of replacing it with an inert URL.
    const svgBackdrop = /(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent);
    // Keep the frosted CSS lens on touch devices: SVG backdrop displacement
    // forces costly compositing as the material canvas moves behind a button.
    if (!element || window.matchMedia("(pointer: coarse)").matches || !svgBackdrop || !CSS.supports("backdrop-filter", `url(#${id})`)) return;
    let previousSize = "";
    const observer = new ResizeObserver(() => {
      const width = Math.round(element.clientWidth);
      const height = Math.round(element.clientHeight);
      if (!width || !height || previousSize === `${width}:${height}`) return;
      previousSize = `${width}:${height}`;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return;
      const pixels = context.createImageData(width, height);
      const radius = height / 2;
      const rim = Math.min(12, radius / 2);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const dx = x + 0.5 - Math.max(radius, Math.min(width - radius, x + 0.5));
        const dy = y + 0.5 - radius;
        const distance = Math.hypot(dx, dy);
        const depth = radius - distance;
        const lens = depth > 0 && depth < rim ? Math.sin(Math.PI * depth / rim) * 0.75 : 0;
        const offset = (y * width + x) * 4;
        pixels.data[offset] = 128 + (distance ? dx / distance : 0) * lens * 127;
        pixels.data[offset + 1] = 128 + (distance ? dy / distance : 0) * lens * 127;
        pixels.data[offset + 2] = 128;
        pixels.data[offset + 3] = 255;
      }
      context.putImageData(pixels, 0, 0);
      filter.current?.setAttribute("width", String(width));
      filter.current?.setAttribute("height", String(height));
      map.current?.setAttribute("href", canvas.toDataURL());
      element.style.backdropFilter = `url(#${id}) saturate(1.35)`;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [id]);

  return <span ref={surface} className="glass-refraction" aria-hidden="true">
    <svg width="0" height="0" focusable="false">
      <defs>
        <filter ref={filter} id={id} x="0" y="0" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage ref={map} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="lens" />
          <feDisplacementMap in="SourceGraphic" in2="lens" scale="9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  </span>;
}
