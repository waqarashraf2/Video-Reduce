import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { FFmpegProvider } from "@/lib/ffmpeg/ffmpeg-provider";
import { AppShell } from "@/components/layout/AppShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://videoreduce.com"),
  title: {
    default: "VideoReduce — Free Video Size Reducer & Online Media Suite",
    template: "%s | VideoReduce",
  },
  description:
    "Reduce video size, downscale resolution, and shrink video file size online for free without losing quality. 100% private in-browser video size reducer & downscaler. No uploads, no limits.",
  keywords: [
    "video size reducer",
    "shrink video size",
    "video shrinker",
    "video downscaler",
    "lower video size",
    "decrease video file size online",
    "reduce video size online free",
    "reduce video quality",
    "low quality video maker",
    "video resolution reducer",
    "make video smaller",
    "optimise video",
    "video compressor",
    "compress video online free",
    "online video compressor",
    "free video compressor",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  verification: {
    google: "TCRQ56_gY9x_4Ll3Mt96Ztuw2wACORXDA3BuBIjGw4U",
  },
  alternates: {
    canonical: "https://videoreduce.com",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://videoreduce.com",
    siteName: "VideoReduce.com",
    title: "VideoReduce — High-Fidelity Video Compressor & Media Suite",
    description:
      "Reduce video file sizes up to 90% with zero quality loss. 100% private in-browser WebAssembly with 24 tools, 10MB to 10GB+ unlimited file sizes.",
    images: [
      {
        url: "https://videoreduce.com/og-image.jpg",
        secureUrl: "https://videoreduce.com/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "VideoReduce — High-Fidelity Video Compressor & Media Suite",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VideoReduce — High-Fidelity Video Compressor & Media Suite",
    description:
      "Reduce video file sizes up to 90% with zero quality loss. 100% private in-browser WebAssembly with 24 tools.",
    images: ["https://videoreduce.com/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "VideoReduce.com",
    url: "https://videoreduce.com",
    logo: "https://videoreduce.com/logo.png",
    description:
      "Free, private, browser-based video compressor and media editing suite powered by WebAssembly.",
    sameAs: [
      "https://github.com/waqarashraf2/Video-Reduce",
    ],
  };

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Google tag (gtag.js) */}
        <Script
          strategy="lazyOnload"
          src="https://www.googletagmanager.com/gtag/js?id=G-53HYP7X4R4"
        />
        <Script
          id="google-analytics"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-53HYP7X4R4');
            `,
          }}
        />
        {/* Microsoft Clarity */}
        <Script
          id="microsoft-clarity"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "z0tswgcxwv");
            `,
          }}
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="48x48" href="/icons/icon-48.png" />
        <link rel="icon" type="image/png" sizes="96x96" href="/icons/icon-96.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <meta name="google-site-verification" content="TCRQ56_gY9x_4Ll3Mt96Ztuw2wACORXDA3BuBIjGw4U" />
        <meta name="google-adsense-account" content="ca-pub-1777386434970264" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1777386434970264"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </head>
      <body className="bg-white font-sans antialiased text-slate-900 min-h-screen selection:bg-red-500 selection:text-white" suppressHydrationWarning>
        <FFmpegProvider>
          <AppShell>{children}</AppShell>
        </FFmpegProvider>
      </body>
    </html>
  );
}
