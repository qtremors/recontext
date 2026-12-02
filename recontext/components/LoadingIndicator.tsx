"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

// M3 Expressive loading indicator on the web: a shape that morphs through expressive
// polygons while it turns. Every shape has the same point count, so clip-path can interpolate.

const POINTS = 60;
/** [lobes, depth] for each shape in the loop: cookie 9, cookie 4, soft burst, pentagon, sunny. */
const SHAPES: [number, number][] = [
  [9, 0.08],
  [4, 0.13],
  [12, 0.055],
  [5, 0.09],
  [8, 0.1],
];

function polygon([lobes, depth]: [number, number]): string {
  const points: string[] = [];
  for (let i = 0; i < POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;
    const radius = 45 * (1 + depth * Math.cos(lobes * angle)) / (1 + depth);
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(2)}% ${(50 + radius * Math.sin(angle)).toFixed(2)}%`);
  }
  return `polygon(${points.join(",")})`;
}

const FRAMES = [...SHAPES, SHAPES[0]].map((shape) => ({ clipPath: polygon(shape), easing: "cubic-bezier(.3,.1,.2,1.15)" }));
const STILL = polygon(SHAPES[0]);

type LoadingIndicatorProps = {
  /** Pixel size of the whole indicator. */
  size?: number;
  /** Puts the shape on a round tonal container, as M3's contained variant does. */
  contained?: boolean;
  label?: string;
  className?: string;
};

export function LoadingIndicator({ size = 40, contained = false, label = "Loading", className }: LoadingIndicatorProps) {
  const shape = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = shape.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const morph = element.animate(FRAMES, { duration: SHAPES.length * 650, iterations: Infinity });
    const turn = element.animate([{ rotate: "0deg" }, { rotate: "360deg" }], { duration: 4800, iterations: Infinity });
    return () => {
      morph.cancel();
      turn.cancel();
    };
  }, []);

  return (
    <span
      role="progressbar"
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        contained && "rounded-full bg-primary-container",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span
        ref={shape}
        className={contained ? "bg-on-primary-container" : "bg-current"}
        style={{ width: size * (contained ? 0.62 : 0.86), height: size * (contained ? 0.62 : 0.86), clipPath: STILL }}
      />
    </span>
  );
}
