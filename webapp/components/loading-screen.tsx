"use client";

import { useEffect, useState } from "react";

export function LoadingScreen() {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev % 3) + 1);
    }, 400);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="flex flex-col items-center gap-6">
        {/* Logo or Brand */}
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
            L
          </div>
          <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Brand Name
          </span>
        </div>

        {/* Dot Loading Animation */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((dot) => (
            <div
              key={dot}
              className={`h-3 w-3 rounded-full transition-all duration-300 ${
                dots >= dot
                  ? "bg-gradient-to-r from-blue-600 to-purple-600 scale-100"
                  : "bg-gray-300 scale-75"
              }`}
              style={{
                animationDelay: `${dot * 0.15}s`,
              }}
            />
          ))}
        </div>

        {/* Loading Text */}
        <p className="text-sm text-gray-600 animate-pulse">Đang tải...</p>
      </div>
    </div>
  );
}

// Alternative Spinner Version
export function SpinnerLoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="flex flex-col items-center gap-6">
        {/* Logo or Brand */}
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
            L
          </div>
          <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Brand Name
          </span>
        </div>

        {/* Spinner */}
        <div className="relative h-16 w-16">
          <div className="absolute inset-0 rounded-full border-4 border-gray-200"></div>
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 border-r-purple-600 animate-spin"></div>
        </div>

        {/* Loading Text */}
        <p className="text-sm text-gray-600 animate-pulse">Đang tải...</p>
      </div>
    </div>
  );
}
