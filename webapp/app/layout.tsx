import { MainLayout } from "@/components/main-layout";
import { LoadingProvider } from "@/components/loading-provider";
import { Inter, Manrope } from "next/font/google";
import type React from "react";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

// (tùy chọn) đặt class sớm theo localStorage/system để tránh nháy
const themeInit = `
(function(){
  try {
    var t = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = t === 'dark' || (t === null && prefersDark) ? 'dark' : 'light';
    var root = document.documentElement;
    root.classList.remove('light','dark');
    root.classList.add(theme);
    root.style.colorScheme = theme;
  } catch(e){}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <LoadingProvider>
            <MainLayout>{children}</MainLayout>
          </LoadingProvider>
          <Toaster position="top-right" richColors />
        </Providers>
      </body>
    </html>
  );
}

export const metadata = { generator: "v0.app" };
