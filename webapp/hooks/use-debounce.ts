import { useRef, useEffect, useCallback } from "react";

type DebouncedFunction<T extends (...args: any[]) => void> = ((
  ...args: Parameters<T>
) => void) & {
  cancel: () => void;
  flush: () => void;
};

/**
 * Hook debounce callback với hỗ trợ cancel() và flush()
 * @param callback - hàm gốc
 * @param delay - thời gian debounce (ms)
 * @returns hàm debounced có thêm cancel() và flush()
 */
export function useDebounce<T extends (...args: any[]) => void>(
  callback: T,
  delay: number
): DebouncedFunction<T> {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastArgs = useRef<Parameters<T>>();
  const lastThis = useRef<any>();

  const debounced = useCallback(
    function (this: any, ...args: Parameters<T>) {
      lastArgs.current = args;
      lastThis.current = this;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callback.apply(lastThis.current, lastArgs.current!);
        timeoutRef.current = null;
      }, delay);
    },
    [callback, delay]
  ) as DebouncedFunction<T>;

  // Cancel: huỷ timeout chưa chạy
  debounced.cancel = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  // Flush: chạy ngay callback với args cuối cùng
  debounced.flush = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      if (lastArgs.current) {
        callback.apply(lastThis.current, lastArgs.current);
      }
    }
  };

  // Clear khi unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debounced;
}
