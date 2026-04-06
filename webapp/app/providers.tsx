// app/providers.tsx
"use client";
import { AuthProvider } from "@/contexts/auth-context";
import { BranchProvider } from "@/contexts/branch-context";
import { OrderFormProvider } from "@/contexts/order-form-context";
import { initialOrderState } from "@/contexts/reducer";
import { queryClient } from "@/queries";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { PhotoProvider } from "react-photo-view";
import "react-photo-view/dist/react-photo-view.css";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <PhotoProvider
        maskOpacity={0.7}
        toolbarRender={({ onScale, scale }) => {
          return (
            <>
              <svg
                className="PhotoView-Slider__toolbarIcon"
                onClick={() => onScale(scale + 1)}
              />
              <svg
                className="PhotoView-Slider__toolbarIcon"
                onClick={() => onScale(scale - 1)}
              />
            </>
          );
        }}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <BranchProvider>
              <OrderFormProvider initial={initialOrderState}>
                {children}
              </OrderFormProvider>
            </BranchProvider>
          </AuthProvider>
        </ThemeProvider>
      </PhotoProvider>
    </QueryClientProvider>
  );
}
