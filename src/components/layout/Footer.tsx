"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ARTICLES } from "@/config/articles";
import { TOOLS } from "@/config/tools";
import { USE_CASES } from "@/config/use-cases";
import { FORMAT_PAIRS } from "@/config/formats";
import { SUPPORTED_LOCALES, SupportedLocale } from "@/config/i18n/locales";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Cpu, Lock, Globe, Sparkles, Laptop } from "lucide-react";

export const Footer: React.FC = () => {
  const pathname = usePathname() || "/";
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];
  const currentLang: SupportedLocale =
    SUPPORTED_LOCALES.includes(firstSegment as SupportedLocale)
      ? (firstSegment as SupportedLocale)
      : "en";

  const getHref = (path: string) => {
    if (currentLang === "en") return path;
    return `/${currentLang}${path}`;
  };

  return (
    <footer className="border-t border-slate-200 bg-[#f8fafc] pt-16 pb-12 text-slate-600">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand & Privacy Statement */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo size="md" />
            <p className="text-sm leading-relaxed text-slate-600 max-w-sm">
              High-performance, WebAssembly-powered video compressor and media suite on VideoReduce.com. A product of the{" "}
              <a
                href="https://versenext.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-red-600 hover:text-red-700 underline underline-offset-4 decoration-red-500/40 transition-colors"
              >
                Verse Next
              </a>{" "}
              innovation ecosystem.
            </p>
            <div className="flex items-center gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200 text-xs text-slate-700 shadow-sm">
              <Lock className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Zero server uploads. Your media files are processed locally inside your browser&apos;s WebAssembly memory.
              </span>
            </div>

            <a
              href="https://versenext.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-red-50 p-3 ring-1 ring-red-200 text-xs text-red-700 hover:bg-red-100/70 hover:text-red-800 transition-all group"
            >
              <Sparkles className="h-4 w-4 text-red-600 shrink-0 group-hover:scale-110 transition-transform" />
              <span>
                <strong className="text-slate-900">Verse Next Innovation</strong> • 100% Free & Open Web Suite ↗
              </span>
            </a>
          </div>

          {/* Format Converters */}
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-[#0B192C]">
              {currentLang === "de" ? "Video-Konverter" : "Format Converters"}
            </p>
            <ul className="mt-4 space-y-2 text-xs">
              {FORMAT_PAIRS.slice(0, 10).map((fp) => (
                <li key={fp.slug}>
                  <Link
                    href={getHref(`/convert/${fp.slug}`)}
                    className="hover:text-red-600 transition-colors"
                  >
                    {currentLang === "de" ? `${fp.fromFormat} in ${fp.toFormat} umwandeln` : fp.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tools/format-converter"
                  className="font-semibold text-red-600 hover:text-red-700"
                >
                  {currentLang === "de" ? "Alle 16 Konverter ➔" : "All 16 Converters ➔"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Solution Hubs / Compress Presets */}
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-[#0B192C]">
              Platform Solutions
            </p>
            <ul className="mt-4 space-y-2 text-xs">
              {USE_CASES.slice(0, 10).map((uc) => (
                <li key={uc.slug}>
                  <Link
                    href={getHref(`/compress/${uc.slug}`)}
                    className="hover:text-red-600 transition-colors"
                  >
                    {uc.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tools/video-compressor"
                  className="font-semibold text-red-600 hover:text-red-700"
                >
                  All 16 Solution Presets ➔
                </Link>
              </li>
            </ul>
          </div>

          {/* Privacy & Legal */}
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-[#0B192C]">
              Privacy & Guides
            </p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <a
                  href="/downloads/VideoReduce-Setup.exe"
                  download
                  className="inline-flex items-center gap-1.5 font-bold text-red-600 hover:text-red-700 bg-red-50 px-2.5 py-1 rounded-lg border border-red-200 transition-all hover:bg-red-100"
                >
                  <Laptop className="h-3.5 w-3.5" />
                  <span>Download Desktop App (.exe)</span>
                </a>
              </li>
              <li>
                <Link href="/articles" className="hover:text-red-600 transition-colors font-semibold text-slate-700">
                  All Knowledge Guides
                </Link>
              </li>
              <li>
                <Link href="/tools/video-compressor" className="hover:text-red-600 transition-colors">
                  Smart Video Compressor
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-red-600 transition-colors">
                  How WebAssembly Works
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-red-600 transition-colors">
                  Frequently Asked Questions (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-red-600 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-red-600 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li className="pt-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Cpu className="h-3.5 w-3.5 text-red-600" />
                  <span>Powered by FFmpeg v0.12 Wasm & Native Engine</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Site-Wide Crawl Directory: All 30 Free Video & AI Tools */}
        <div className="border-t border-slate-200 pt-8 space-y-3">
          <p className="text-xs font-black uppercase tracking-wider text-[#0B192C]">
            All {TOOLS.length} Free In-Browser Video &amp; AI Tools
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {TOOLS.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="text-slate-600 hover:text-red-600 transition-colors"
              >
                {tool.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Global 7-Language Switcher */}
        <div className="border-t border-slate-200 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Globe className="h-4 w-4 text-red-600" />
              <span>Select Language / Idioma / Sprache / भाषा:</span>
            </div>
            <LanguageSwitcher />
          </div>
        </div>

        {/* Copyright */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} VideoReduce.com — An Innovation by{" "}
            <a
              href="https://versenext.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-red-600 hover:text-red-700 hover:underline"
            >
              Verse Next
            </a>
            .
          </p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-slate-500">
              <Globe className="h-3.5 w-3.5 text-red-600" />
              videoreduce.com
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
