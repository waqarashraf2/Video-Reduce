import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact VideoReduce — Support & Feedback",
  description:
    "Contact the VideoReduce.com and Verse Next engineering team for support, bug reports, feature requests, or partnership inquiries.",
  alternates: {
    canonical: "https://videoreduce.com/contact",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
