"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/components/language-provider";
import { CropLensLogo } from "@/components/brand-logo";
import {
  FIELD_DEMO_SAMPLES,
  saveDemoSession,
  FieldDemoSample,
} from "@/lib/demo-samples";
import {
  Camera,
  Upload,
  Focus,
  Cpu,
  ShieldCheck,
  Leaf,
  Sparkles,
  ArrowRight,
  Activity,
  Layers,
  Compass,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";

export default function HomePage() {
  const { t, language } = useLanguage();
  const router = useRouter();

  const [isDragging, setIsDragging] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle demo specimen selection
  const handleSelectDemo = (sample: FieldDemoSample) => {
    setActiveDemoId(sample.id);
    saveDemoSession(sample);
    router.push("/scan");
  };

  // Stage user-selected file and route to scan workstation
  const stageFileAndNavigate = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("croplens_staged_image", dataUrl);
          sessionStorage.removeItem("croplens_demo_session");
        } catch (err) {
          console.warn("Storage write failed:", err);
        }
      }
      router.push("/scan");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      stageFileAndNavigate(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      stageFileAndNavigate(e.target.files[0]);
    }
  };

  return (
    <div className="min-h-screen bg-[#070e0a] text-zinc-100 antialiased selection:bg-emerald-500 selection:text-black">
      {/* Background Subtle Technical Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#15803d_1px,transparent_1px)] [background-size:28px_28px] opacity-15 pointer-events-none" />

      <main className="relative z-10 container max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-12">
        {/* Header Hero Section */}
        <header className="space-y-6 text-center max-w-4xl mx-auto pt-4 sm:pt-6">
          {/* Institutional Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/40 text-emerald-300 text-xs sm:text-sm font-mono tracking-wider backdrop-blur-md shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold">{t("home.badge")}</span>
          </div>

          {/* Primary Strand-Inspired Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
            {t("home.headline")}
          </h1>

          {/* Subheadline Technical Summary */}
          <p className="text-base sm:text-lg text-emerald-100/80 max-w-2xl mx-auto leading-relaxed">
            {t("home.subheadline")}
          </p>
        </header>

        {/* 3-Step Botanical Value Ribbon */}
        <section
          aria-label="Diagnostic Pipeline"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {/* Step 1: Optical Alignment */}
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5 sm:p-6 backdrop-blur-sm relative overflow-hidden transition-all duration-200 hover:border-emerald-500/40">
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl font-mono font-bold text-emerald-400/60">01</span>
              <div className="p-2.5 rounded-xl bg-emerald-900/40 text-emerald-300 border border-emerald-500/20">
                <Focus className="h-5 w-5" />
              </div>
            </div>
            <h2 className="text-base font-bold text-white mb-2">
              {t("home.ribbon.step1Title")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-normal">
              {t("home.ribbon.step1Desc")}
            </p>
          </div>

          {/* Step 2: DINOv3 ViT-B Representation */}
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5 sm:p-6 backdrop-blur-sm relative overflow-hidden transition-all duration-200 hover:border-emerald-500/40">
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl font-mono font-bold text-emerald-400/60">02</span>
              <div className="p-2.5 rounded-xl bg-emerald-900/40 text-emerald-300 border border-emerald-500/20">
                <Cpu className="h-5 w-5" />
              </div>
            </div>
            <h2 className="text-base font-bold text-white mb-2">
              {t("home.ribbon.step2Title")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-normal">
              {t("home.ribbon.step2Desc")}
            </p>
          </div>

          {/* Step 3: Phased IPM Remediation */}
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5 sm:p-6 backdrop-blur-sm relative overflow-hidden transition-all duration-200 hover:border-emerald-500/40">
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl font-mono font-bold text-emerald-400/60">03</span>
              <div className="p-2.5 rounded-xl bg-emerald-900/40 text-emerald-300 border border-emerald-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <h2 className="text-base font-bold text-white mb-2">
              {t("home.ribbon.step3Title")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-normal">
              {t("home.ribbon.step3Desc")}
            </p>
          </div>
        </section>

        {/* Central Interactive Console Card */}
        <section aria-label="Interactive Diagnostic Console" className="space-y-4">
          <Card className="border-emerald-500/30 bg-[#09150e]/90 backdrop-blur-md shadow-2xl rounded-3xl overflow-hidden">
            {/* Console Control Bar */}
            <div className="p-4 sm:p-6 border-b border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-emerald-950/40">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-900/50 border border-emerald-400/30 text-emerald-300">
                  <CropLensLogo size="sm" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    {t("home.console.title")}
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      LIVE
                    </span>
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {t("home.console.subtitle")}
                  </p>
                </div>
              </div>

              {/* Status Telemetry Pin */}
              <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-emerald-400/90 bg-black/40 px-3 py-1.5 rounded-full border border-emerald-500/20">
                <Activity className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
                <span>ViT-B ENGINE: ONLINE</span>
              </div>
            </div>

            <CardContent className="p-6 sm:p-8 space-y-8">
              {/* Central Drag-and-Drop Zone */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`relative group cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-200 ${
                  isDragging
                    ? "border-emerald-400 bg-emerald-950/60 scale-[1.01]"
                    : "border-emerald-500/30 hover:border-emerald-400/60 bg-black/30 hover:bg-black/50"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileInputChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                />

                {/* Reticle Visual Accent Overlay */}
                <div className="absolute inset-4 sm:inset-6 pointer-events-none opacity-40 group-hover:opacity-80 transition-opacity">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400" />
                </div>

                <div className="max-w-md mx-auto space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-900/40 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-inner group-hover:scale-105 transition-transform">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base sm:text-lg font-bold text-white">
                      {t("home.console.dropPrompt")}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {t("home.console.dropHelp")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Viewfinder & Scanner Quick Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Button
                  onClick={() => router.push("/scan?trigger=camera")}
                  size="lg"
                  className="w-full sm:w-auto min-w-[220px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-2.5 shadow-lg shadow-emerald-900/30 field-touch-target"
                >
                  <Camera className="h-5 w-5" />
                  {t("home.console.launchCamera")}
                </Button>

                <Button
                  onClick={() => fileInputRef.current?.click()}
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto min-w-[220px] border-emerald-500/40 text-emerald-200 hover:bg-emerald-950/50 hover:text-white font-semibold gap-2.5 field-touch-target"
                >
                  <Upload className="h-5 w-5" />
                  {t("home.console.uploadPhoto")}
                </Button>
              </div>

              {/* One-Click Field Leaf Demo Tray */}
              <div className="pt-6 border-t border-emerald-500/20 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-emerald-400" />
                      <h3 className="text-sm sm:text-base font-bold text-white">
                        {t("home.demo.title")}
                      </h3>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {t("home.demo.subtitle")}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400/80">
                    ONE-CLICK LIVE DEMO
                  </span>
                </div>

                {/* 3 Interactive Specimen Chips */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                  {FIELD_DEMO_SAMPLES.map((sample) => {
                    const isSelected = activeDemoId === sample.id;
                    return (
                      <div
                        key={sample.id}
                        onClick={() => handleSelectDemo(sample)}
                        data-testid={`demo-chip-${sample.id}`}
                        className={`group relative rounded-2xl border p-3.5 sm:p-4 text-left transition-all duration-200 cursor-pointer overflow-hidden ${
                          isSelected
                            ? "border-emerald-400 bg-emerald-950/70 shadow-lg shadow-emerald-900/40"
                            : "border-emerald-500/20 bg-zinc-950/50 hover:border-emerald-500/50 hover:bg-zinc-950/80"
                        }`}
                      >
                        {/* Sample Specimen Image Thumbnail */}
                        <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden mb-3 border border-emerald-500/20 bg-black/60">
                          <img
                            src={sample.image_url}
                            alt={sample.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute top-2 left-2">
                            <Badge
                              variant="outline"
                              className="bg-black/70 backdrop-blur-sm border-emerald-500/40 text-[10px] text-emerald-300 font-mono"
                            >
                              {sample.crop}
                            </Badge>
                          </div>
                          <div className="absolute bottom-2 right-2">
                            <Badge className="bg-emerald-600/90 text-white text-[10px] font-mono">
                              Δθ {sample.delta_theta.radians.toFixed(3)} rad
                            </Badge>
                          </div>
                        </div>

                        {/* Title & Vernacular Name */}
                        <div className="space-y-1 mb-3">
                          <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                            {language === "fil" ? sample.title_fil : sample.title}
                          </h4>
                          <p className="text-[11px] text-zinc-400 italic line-clamp-1">
                            {sample.scientific_name}
                          </p>
                          <p className="text-xs text-zinc-300 line-clamp-1">
                            {language === "fil"
                              ? sample.description_fil
                              : sample.description_en}
                          </p>
                        </div>

                        {/* Bottom Trigger Action */}
                        <div className="pt-2 border-t border-emerald-500/10 flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-emerald-400 group-hover:underline flex items-center gap-1">
                            {t("home.demo.run")}
                            <ArrowRight className="h-3 w-3" />
                          </span>
                          <span className="text-[10px] font-mono text-zinc-400">
                            {(sample.confidence * 100).toFixed(1)}% conf
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Technical Architecture & Telemetry Ribbon */}
        <section
          aria-label="System Architecture Telemetry"
          className="rounded-3xl border border-emerald-500/20 bg-[#09150e]/60 p-6 sm:p-8 backdrop-blur-md"
        >
          <div className="flex items-center gap-2 mb-6 text-emerald-400">
            <Layers className="h-5 w-5" />
            <h3 className="text-sm font-mono uppercase tracking-wider font-bold">
              {t("home.telemetry.badge")}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-emerald-500/10 bg-black/40 p-4 space-y-1">
              <span className="text-[11px] font-mono text-zinc-400 block">
                {t("home.telemetry.backboneTitle")}
              </span>
              <p className="text-sm font-mono font-bold text-emerald-300">
                {t("home.telemetry.backboneVal")}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/10 bg-black/40 p-4 space-y-1">
              <span className="text-[11px] font-mono text-zinc-400 block">
                {t("home.telemetry.lossTitle")}
              </span>
              <p className="text-sm font-mono font-bold text-emerald-300">
                {t("home.telemetry.lossVal")}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/10 bg-black/40 p-4 space-y-1">
              <span className="text-[11px] font-mono text-zinc-400 block">
                {t("home.telemetry.cropsTitle")}
              </span>
              <p className="text-sm font-mono font-bold text-emerald-300">
                {t("home.telemetry.cropsVal")}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/10 bg-black/40 p-4 space-y-1">
              <span className="text-[11px] font-mono text-zinc-400 block">
                {t("home.telemetry.controlsTitle")}
              </span>
              <p className="text-sm font-mono font-bold text-emerald-300">
                {t("home.telemetry.controlsVal")}
              </p>
            </div>
          </div>
        </section>

        {/* Supported Urban Crops Section */}
        <section aria-label="Supported Crops" className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Leaf className="h-5 w-5 text-emerald-400" />
              {t("home.crops.title")}
            </h3>
            <p className="text-xs text-zinc-400">
              {t("home.crops.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tomato */}
            <Card className="border-emerald-500/20 bg-zinc-950/60 hover:border-emerald-500/40 transition-all">
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base text-white">
                    Kamatis (Tomato)
                  </CardTitle>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    Solanaceae
                  </Badge>
                </div>
                <CardDescription className="text-xs font-mono text-emerald-400/80">
                  Solanum lycopersicum
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2 text-xs text-zinc-300 space-y-2">
                <p>
                  <strong>{language === "fil" ? "Mga Sakit:" : "Conditions:"}</strong> Bacterial Spot, Early Blight, Late Blight, Septoria Leaf Spot, Yellow Leaf Curl, Mosaic Virus.
                </p>
                <div className="pt-2">
                  <Link
                    href="/scan"
                    className="text-[11px] font-mono text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    {language === "fil" ? "Suriin ang Kamatis" : "Diagnose Tomato"} &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Eggplant */}
            <Card className="border-emerald-500/20 bg-zinc-950/60 hover:border-emerald-500/40 transition-all">
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base text-white">
                    Talong (Eggplant)
                  </CardTitle>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    Solanaceae
                  </Badge>
                </div>
                <CardDescription className="text-xs font-mono text-emerald-400/80">
                  Solanum melongena
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2 text-xs text-zinc-300 space-y-2">
                <p>
                  <strong>{language === "fil" ? "Mga Sakit:" : "Conditions:"}</strong> Phytophthora Blight, Cercospora Spot, Aphids, Flea Beetles, Bacterial Wilt, Tobacco Mosaic Virus.
                </p>
                <div className="pt-2">
                  <Link
                    href="/scan"
                    className="text-[11px] font-mono text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    {language === "fil" ? "Suriin ang Talong" : "Diagnose Eggplant"} &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Okra */}
            <Card className="border-emerald-500/20 bg-zinc-950/60 hover:border-emerald-500/40 transition-all">
              <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base text-white">
                    Okra (Lady&apos;s Finger)
                  </CardTitle>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    Malvaceae
                  </Badge>
                </div>
                <CardDescription className="text-xs font-mono text-emerald-400/80">
                  Abelmoschus esculentus
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2 text-xs text-zinc-300 space-y-2">
                <p>
                  <strong>{language === "fil" ? "Mga Sakit:" : "Conditions:"}</strong> Cercospora Leaf Spot, Powdery Mildew, Downy Mildew, Leaf Curl Virus, Alternaria Spot.
                </p>
                <div className="pt-2">
                  <Link
                    href="/scan"
                    className="text-[11px] font-mono text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    {language === "fil" ? "Suriin ang Okra" : "Diagnose Okra"} &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
