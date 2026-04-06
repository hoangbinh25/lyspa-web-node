"use client";

import { useLoading as useLoadingContext } from "@/components/loading-provider";

// Re-export for easier imports
export const useLoading = useLoadingContext;

// Example usage helper
export function withLoading<T>(
  fn: () => Promise<T>,
  loadingContext: ReturnType<typeof useLoadingContext>
): Promise<T> {
  loadingContext.showLoading();
  return fn().finally(() => {
    loadingContext.hideLoading();
  });
}
