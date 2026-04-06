"use client";

import type React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CollapsibleCardSectionProps {
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  headerColor?: string;
  borderColor?: string;
  icon?: React.ReactNode;
}

export function CollapsibleCardSection({
  title,
  children,
  defaultExpanded = true,
  headerColor = "bg-blue-50",
  borderColor = "border-blue-200",
  icon,
}: CollapsibleCardSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [isAnimating, setIsAnimating] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Helper: run open/close transition by animating height (px)
  const animate = (open: boolean) => {
    const el = contentRef.current;
    if (!el) return;

    setIsAnimating(true);

    // Clear any previous inline styles
    el.style.willChange = "height, opacity, transform";
    el.style.overflow = "hidden";

    const currentHeight = el.getBoundingClientRect().height;
    const targetHeight = open ? el.scrollHeight : 0;

    // If opening, from currentHeight (0 or something) -> targetHeight
    // If closing, from currentHeight -> 0
    // Force starting height
    el.style.height = `${currentHeight}px`;
    el.style.opacity = open ? "0" : "1";
    el.style.transform = open ? "translateY(-4px)" : "translateY(0)";

    // Next frame → apply target
    requestAnimationFrame(() => {
      el.style.transition =
        "height 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease, transform 240ms ease";
      el.style.height = `${targetHeight}px`;
      el.style.opacity = open ? "1" : "0";
      el.style.transform = open ? "translateY(0)" : "translateY(-4px)";
    });

    const onEnd = (e: TransitionEvent) => {
      if (e.propertyName !== "height") return;

      el.style.transition = "";
      el.style.willChange = "";
      el.style.overflow = open ? "visible" : "hidden";
      el.style.height = open ? "auto" : "0px";
      setIsAnimating(false);
      el.removeEventListener("transitionend", onEnd);
    };

    el.addEventListener("transitionend", onEnd);
  };

  // Run animation when toggling
  useLayoutEffect(() => {
    if (!contentRef.current) return;
    // On first mount respect defaultExpanded without animating
    contentRef.current.style.height = isExpanded ? "auto" : "0px";
    contentRef.current.style.opacity = isExpanded ? "1" : "0";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Skip the very first render (already set above)
    if (!contentRef.current) return;
    animate(isExpanded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExpanded]);

  // Keep height in sync if children size changes while expanded
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if (!isExpanded || isAnimating) return;
        // If expanded and not animating, maintain height:auto (no jump).
        el.style.height = "auto";
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [isExpanded, isAnimating]);

  const panelId = `collapsible-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className={`rounded-lg border ${borderColor} overflow-hidden`}>
      <div
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded((v) => !v)}
        className={`${headerColor} w-full p-3 transition-opacity hover:opacity-90 cursor-pointer focus:outline-none`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <h3 className="font-medium text-gray-800">{title}</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 data-[open=true]:rotate-180 transition-transform"
            data-open={isExpanded}
            tabIndex={-1}
          >
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div
        id={panelId}
        ref={contentRef}
        className="bg-white will-change-auto"
        style={{
          height: defaultExpanded ? "auto" : "0px",
          opacity: defaultExpanded ? 1 : 0,
        }}
      >
        <div className="p-3">{children}</div>
      </div>
    </div>
  );
}
