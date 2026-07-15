import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { GlobalSearch } from "@/components/search/global-search";

export const metadata: Metadata = { title: "WorldCup Capital — Invest in Nations", description: "The real-time football financial market." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Providers>{children}<GlobalSearch/></Providers></body></html>;
}
