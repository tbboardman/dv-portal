import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Silkscreen } from "next/font/google";
import Link from "next/link";
import { TelemetrySync } from "@/components/TelemetrySync";
import { getCourse } from "@/lib/content";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen", display: "swap" });

const course = getCourse();

export const metadata: Metadata = {
  title: { default: `DV//PORTAL — ${course.title}`, template: "%s — DV//PORTAL" },
  description: course.subtitle,
};

export const viewport: Viewport = { themeColor: "#0B0E14" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable} ${silkscreen.variable}`}>
      <body className="min-h-dvh">
        <header className="scanlines sticky top-0 z-30 border-b border-edge bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="group flex items-center gap-3">
              <span className="led led-on" aria-hidden />
              <span className="font-mono text-sm font-bold tracking-[0.2em] text-ink group-hover:text-phosphor">
                DV<span className="text-phosphor">//</span>PORTAL
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/reference/" className="btn btn-primary px-3 py-1.5 text-[11px]">
                REF
              </Link>
              <span className="tag hidden sm:inline-flex">
                SYS: ONLINE <span className="animate-blink text-phosphor">█</span>
              </span>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <Link
          href="/reference/"
          aria-label="Open SystemVerilog and UVM reference"
          className="btn btn-primary fixed top-1/2 right-0 z-40 hidden -translate-y-1/2 px-2 py-4 text-[10px] [writing-mode:vertical-rl] sm:inline-flex"
        >
          REFERENCE
        </Link>
        <footer className="border-t border-edge">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] tracking-wider text-muted sm:px-6">
            <span>{course.title.toUpperCase()} // {course.total_weeks} WEEKS</span>
            <span>TELEMETRY STORED LOCALLY · NO BACKEND</span>
          </div>
        </footer>
        <TelemetrySync />
      </body>
    </html>
  );
}
