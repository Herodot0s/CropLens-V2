import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { LanguageProvider } from "@/components/language-provider";
import { AuthProfileProvider } from "@/components/auth-provider";
import { BottomActionDock } from "@/components/bottom-action-dock";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "CropLens V2 - QCU Urban Farming Foliar Diagnostic",
  description:
    "Foliar pathology diagnostic web application for Quezon City University urban farming community. Powered by DINOv3 deep vision.",
  manifest: "/manifest.json",
  icons: {
    icon: ["/favicon.ico", "/favicon.svg"],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#15803d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col font-sans antialiased bg-canvas text-ink overflow-x-hidden">
        <LanguageProvider>
          <AuthProfileProvider>
            <Navbar />
            <main className="flex-1 pb-24 md:pb-0">{children}</main>
            <footer className="border-t border-hairline pt-6 pb-28 md:pb-6 bg-canvas-soft text-xs text-ink/70 min-h-[105px] flex items-center rounded-none">
              <div className="mx-auto w-full max-w-[1140px] px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
                  <span className="font-serif font-normal text-ink">CropLens V2</span>
                  <span className="hidden sm:inline text-ink/40">&bull;</span>
                  <span>Quezon City University Urban Farming Program</span>
                </div>
                <p className="font-mono text-xs text-ink/60 text-center sm:text-right">
                  DINOv3 ViT-B/16 Metric Taxonomy &amp; DA-BAR 3-Tier IPM Field Protocol
                </p>
              </div>
            </footer>
            <BottomActionDock />
            <Toaster />
          </AuthProfileProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
