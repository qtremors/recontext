import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/ui/Navbar";

export const metadata: Metadata = {
  title: "ReConText",
  description: "Developer Cheat Sheets & Knowledge Base",
  icons: {
    icon: "/recontext.png",
    apple: "/recontext.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#0B1120] text-foreground antialiased selection:bg-primary/30">

        <Navbar />

        {/* Main Content */}
        <div className="flex-1 relative z-0">
          {/* Gradient Background Effect */}
          <div className="fixed inset-0 pointer-events-none z-[-1]">
            <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />
            <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-accent/5 blur-[100px]" />
          </div>

          <main className="flex-1 w-full">
            {children}
          </main>

          <footer className="border-t border-border py-8 text-center text-muted text-sm bg-background/50 backdrop-blur-sm mt-20">
            <div className="flex items-center justify-center gap-4 mb-2">
              Built with ReConText
            </div>
            <p className="opacity-50">© 2026 Tremors Research Hub</p>
          </footer>
        </div>

      </body>
    </html>
  );
}
