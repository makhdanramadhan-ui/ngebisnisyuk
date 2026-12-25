"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function RenderWhenVisible({
  minHeight,
  children,
}: {
  minHeight: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "64px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className="flex w-full min-w-0 flex-1 flex-col" style={{ minHeight }}>
      {visible ? (
        children
      ) : (
        <div
          className="w-full flex-1 animate-pulse rounded-2xl bg-raised/50"
          style={{ minHeight }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
