"use client";

import * as React from "react";
import { useState, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { Input } from "@/components/ui/input";
import { Search, User } from "lucide-react";
import { useCustomers } from "@/queries/useCustomers";
import { Customer, transformApiCustomer } from "@/lib/api/customers";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

interface CustomerAutocompleteProps {
  value: string;
  onChange: (value: string, customer?: Customer) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function CustomerAutocomplete({
  value,
  onChange,
  placeholder = "Tìm khách hàng theo tên, email hoặc số điện thoại",
  className,
  disabled,
}: CustomerAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1); // highlighted index
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // ---- search params ăn theo value bên ngoài
  const [params, setParams] = useState({
    page_index: 0,
    page_size: 10,
    text_search: value,
  });
  useEffect(() => {
    setParams((p) => ({ ...p, text_search: value, page_index: 0 }));
    setHi(-1);
    if (value && !open) setOpen(true);
  }, [value]); // eslint-disable-line

  const { data, fetchNextPage, hasNextPage, isFetching } = useCustomers(params);
  const items = useMemo<Customer[]>(
    () => data?.pages.flatMap((pg) => pg.data.map(transformApiCustomer)) ?? [],
    [data]
  );

  // ---- đóng khi click outside (kể cả khi panel nằm ngoài body)
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!inputRef.current?.contains(t) && !panelRef.current?.contains(t))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // ---- lazy load
  const loadMore = useDebounce(() => {
    if (hasNextPage && !isFetching) fetchNextPage();
  }, 250);

  // ---- định vị panel qua Portal (fixed, theo rect của input)
  const [styles, setStyles] = useState<React.CSSProperties>({});
  useLayoutEffect(() => {
    if (!open || !inputRef.current) return;
    const el = inputRef.current;
    const compute = () => {
      const r = el.getBoundingClientRect();
      setStyles({
        position: "fixed",
        top: r.bottom + 6, // sideOffset
        left: r.left,
        width: r.width,
        zIndex: 1000, // cao hơn modal
        maxHeight: "90vh",
      });
    };
    compute();

    const ro = new ResizeObserver(compute);
    ro.observe(el);
    const onScroll = () => compute();
    const onResize = () => compute();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // ---- handlers
  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    if (!open) setOpen(true);
    setHi(-1);
  };

  const selectCustomer = (c: Customer) => {
    onChange(c.name, c);
    setOpen(false);
    setHi(-1);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (hi >= 0 && items[hi]) selectCustomer(items[hi]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setHi(-1);
    }
  };

  const onPanelScroll: React.UIEventHandler<HTMLDivElement> = (e) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) loadMore();
  };

  return (
    <>
      {/* Ô nhập (trigger) */}
      <div className="relative">
        <Input
          ref={inputRef}
          value={value}
          onChange={onInputChange}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className={cn("pr-10", className)}
        />
        <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
      </div>

      {/* Dropdown render qua Portal → không bị clip */}
      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={styles}
            className="rounded-md border border-gray-200 bg-white shadow-xl overflow-auto"
            role="listbox"
            aria-label="Kết quả khách hàng"
            onScroll={onPanelScroll}
          >
            {items.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-gray-500">
                {value ? "Không tìm thấy khách hàng" : "Nhập để tìm khách hàng"}
              </div>
            ) : (
              items.map((c, idx) => (
                <div
                  key={c.id}
                  role="option"
                  aria-selected={idx === hi}
                  onMouseEnter={() => setHi(idx)}
                  // dùng onMouseDown để không blur input trước khi chọn
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectCustomer(c);
                  }}
                  className={cn(
                    "px-4 py-3 cursor-pointer border-b last:border-b-0 border-gray-100 transition-colors",
                    idx === hi ? "bg-blue-50" : "hover:bg-blue-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 text-sm truncate">
                          {c.name}
                        </span>
                        {c.address && (
                          <span className="text-[11px] text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full truncate max-w-[160px]">
                            {c.address}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-xs text-gray-600">
                        {c.email && (
                          <span className="truncate max-w-[180px]">
                            📧 {c.email}
                          </span>
                        )}
                        {c.phone && (
                          <span className="truncate max-w-[120px]">
                            📞 {c.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}

            {hasNextPage && (
              <div className="py-2 text-center text-[11px] text-gray-400">
                Đang tải thêm…
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
