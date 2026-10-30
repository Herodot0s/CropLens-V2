import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "CropLens V2 - QCU Urban Farming Foliar Diagnostic",
  description:
    "Foliar pathology diagnostic web application for Quezon City University urban farming community. Powered by DINOv3 deep vision.",
  manifest: "/manifest.json",
  themeColor: "#15803d",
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
      <body className="min-h-screen flex flex-col font-sans antialiased bg-slate-50/50">
        <Navbar />
        <main className="flex-1 pb-16">{children}</main>
        <footer className="border-t py-6 bg-white/60 text-center text-xs text-muted-foreground">
          <div className="container">
            CropLens V2 &bull; Quezon City University Urban Farming Program &bull; Proof of Concept
          </div>
        </footer>
      </body>
    </html>
  );
}
