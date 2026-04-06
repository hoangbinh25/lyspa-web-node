"use client";

import type { ReactNode } from "react";

interface HistorySectionCardProps {
  title: string;
  count?: number;
  dotClassName: string;
  countClassName: string;
  action?: ReactNode;
  actionClassName?: string;
  onClick?: () => void;
}

export function HistorySectionCard({
  title,
  count,
  dotClassName,
  countClassName,
  action,
  actionClassName,
  onClick,
}: HistorySectionCardProps) {
  return (
    <div
      className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2 py-1.5 transition-colors duration-200 hover:bg-slate-50 hover:border-slate-300"
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="flex items-center space-x-2">
        <div className={`h-2 w-2 rounded-full ${dotClassName}`}></div>
        <span className="text-[12px] font-medium text-slate-700">{title}</span>
      </div>
      <div className="flex items-center space-x-2">
        {typeof count === "number" && (
          <span
            className={`rounded-full border border-slate-200 bg-slate-100 px-1.5 py-0 text-[9px] font-semibold text-slate-900 ${countClassName}`}
          >
            {count}
          </span>
        )}
      </div>
    </div>
  );
}
