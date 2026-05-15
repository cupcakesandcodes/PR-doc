import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PRDoc — AI Documentation That Writes Itself",
  description:
    "PRDoc automatically raises a documentation PR whenever you merge a code PR. AI-powered, human-approved.",
  openGraph: {
    title: "PRDoc — AI Documentation That Writes Itself",
    description: "Stop letting docs rot. PRDoc keeps them fresh automatically.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#0a0a0f] text-white antialiased`}>
        <Navbar />
        <main className="pt-14">{children}</main>
      </body>
    </html>
  );
}
