import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import "@fontsource-variable/ibm-plex-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kuroshio Climate Data and Risk Platform · Qatar bank demo",
  description: "Demo environment: fictional data, illustrative factors and scenarios.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
