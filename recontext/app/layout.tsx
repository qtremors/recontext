import type { Metadata, Viewport } from "next";
import { Roboto_Flex } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no font requests leave the site at runtime.
const flex = Roboto_Flex({ subsets: ["latin"], variable: "--font-flex", display: "swap", axes: ["opsz"] });

export const metadata: Metadata = {
  title: { default: "ReConText", template: "%s · ReConText" },
  description: "Capture project ideas with /name and hand them to your agents.",
  applicationName: "ReConText",
  appleWebApp: { capable: true, title: "ReConText", statusBarStyle: "black" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={flex.variable}>
      <body>{children}</body>
    </html>
  );
}
