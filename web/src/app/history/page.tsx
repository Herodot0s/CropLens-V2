"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatPercent } from "@/lib/utils";
import {
  History,
  Trash2,
  ExternalLink,
  Filter,
  Camera,
  AlertCircle,
  X,
  Leaf,
  Sparkles,
  ShieldAlert,
} from "lucide-react";

interface RemediationTier {
  cultural: string;
  organic: string;
  chemical: string;
}

interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: RemediationTier;
}

interface ScanRecord {
  id: string;
  userId: string;
  imageUrl: string;
  storagePath?: string;
  cropContext: string;
  predictedCrop: string;
  predictedCondition: string;
  vernacularName?: string;
  confidence: number;
  isOod: boolean;
  topDiagnoses: DiagnosticCandidate[];
  remediation: RemediationTier;
  verifierUsed: boolean;
  verificationStatus: string;
  diagnosticRationale?: string;
  createdAt: string;
}

export default function HistoryPage() {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>("all");
  const [activeModalScan, setActiveModalScan] = useState<ScanRecord | null>(null);
  const [activeRemediationTier, setActiveRemediationTier] = useState<"cultural" | "organic" | "chemical">("cultural");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchScans = async (cropFilter: string = "all") => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      const queryParam = cropFilter !== "all" ? `?crop=${encodeURIComponent(cropFilter)}` : "";
      const res = await fetch(`/api/scans${queryParam}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to load diagnostic scan history");
      }

      const data = await res.json();
      setScans(data.scans || []);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans(selectedCrop);
  }, [selectedCrop]);

  const handleDeleteScan = async (scanId: string) => {
    if (!confirm("Are you sure you want to delete this scan record? The associated image will also be removed.")) {
      return;
    }

    setDeletingId(scanId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch(`/api/scans?id=${scanId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to delete scan record");
      }

      setScans((prev) => prev.filter((s) => s.id !== scanId));
      if (activeModalScan?.id === scanId) {
        setActiveModalScan(null);
      }
    } catch (err: any) {
      alert(err.message || "Could not delete scan");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container py-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground flex items-center gap-2">
            <History className="h-6 w-6 text-primary" /> Diagnostic Scan History
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Review your previously diagnosed foliage, differential candidates, and remediation guidance.
          </p>
        </div>

        <Link href="/scan">
          <Button size="sm" className="gap-1.5 self-start sm:self-auto">
            <Camera className="h-4 w-4" /> New Scan
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 scrollbar-none">
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 mr-1">
          <Filter className="h-3.5 w-3.5" /> Crop:
        </span>
        {[
          { id: "all", label: "All Crops" },
          { id: "Tomato", label: "Tomato (Kamatis)" },
          { id: "Eggplant", label: "Eggplant (Talong)" },
          { id: "Okra", label: "Okra" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedCrop(tab.id)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              selectedCrop === tab.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scans List / Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-muted-foreground">
          Loading scan records...
        </div>
      ) : errorMsg ? (
        <div className="rounded-xl bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span>{errorMsg}</span>
        </div>
      ) : scans.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
            <Leaf className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">No Diagnostic Scans Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {selectedCrop === "all"
              ? "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf."
              : `No diagnostic records found for ${selectedCrop}.`}
          </p>
          <Link href="/scan">
            <Button size="sm" className="gap-2">
              <Camera className="h-4 w-4" /> Scan a Leaf Now
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scans.map((scan) => (
            <Card
              key={scan.id}
              className="overflow-hidden hover:shadow-md transition-shadow border-emerald-100/80 bg-white"
            >
              <div className="flex p-4 gap-3.5">
                {/* Thumbnail Image */}
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 border">
                  {scan.imageUrl ? (
                    <img
                      src={scan.imageUrl}
                      alt={scan.predictedCondition}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                      <Leaf className="h-8 w-8 opacity-30" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-col justify-between flex-1 min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                        {scan.predictedCrop}
                      </Badge>
                      <span className="text-xs font-bold text-emerald-800">
                        {formatPercent(scan.confidence)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-foreground leading-tight truncate">
                      {scan.predictedCondition}
                    </h3>
                    {scan.vernacularName && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {scan.vernacularName}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t mt-2">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(scan.createdAt)}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteScan(scan.id)}
                        disabled={deletingId === scan.id}
                        title="Delete scan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs px-2.5 gap-1"
                        onClick={() => {
                          setActiveModalScan(scan);
                          setActiveRemediationTier("cultural");
                        }}
                      >
                        <span>Details</span>
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rich Detail Inspection Modal */}
      {activeModalScan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background border shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setActiveModalScan(null)}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="success">{activeModalScan.predictedCrop}</Badge>
              {activeModalScan.verifierUsed && (
                <Badge variant="secondary" className="text-[10px]">
                  Cloud Verified
                </Badge>
              )}
              <span className="text-xs text-muted-foreground ml-auto pr-8">
                {formatDate(activeModalScan.createdAt)}
              </span>
            </div>

            <h2 className="text-xl font-extrabold text-foreground mb-1">
              {activeModalScan.predictedCondition}
            </h2>
            {activeModalScan.vernacularName && (
              <p className="text-xs text-emerald-800 font-medium italic mb-4">
                Tagalog: {activeModalScan.vernacularName}
              </p>
            )}

            {/* Image Preview */}
            {activeModalScan.imageUrl && (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black/5 border mb-5 flex items-center justify-center">
                <img
                  src={activeModalScan.imageUrl}
                  alt={activeModalScan.predictedCondition}
                  className="max-h-64 w-auto object-contain mx-auto"
                />
              </div>
            )}

            {/* Top-3 Differential Candidates */}
            <div className="rounded-xl border bg-slate-50/70 p-4 mb-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> Top-3 Differential Predictions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {activeModalScan.topDiagnoses && activeModalScan.topDiagnoses.length > 0 ? (
                  activeModalScan.topDiagnoses.map((cand, i) => (
                    <div key={i} className="rounded-lg bg-white p-2.5 border text-xs space-y-1">
                      <div className="flex justify-between items-center text-[10px] text-muted-foreground font-semibold">
                        <span>#{i + 1} Candidate</span>
                        <span className="font-bold text-foreground">
                          {formatPercent(cand.confidence)}
                        </span>
                      </div>
                      <p className="font-bold text-foreground truncate">{cand.condition}</p>
                      <Progress value={cand.confidence * 100} className="h-1" />
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-muted-foreground">No differential candidates recorded.</div>
                )}
              </div>
            </div>

            {/* Remediation Protocol */}
            <div className="rounded-xl border bg-white p-4 mb-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-primary" /> Remediation Protocol
                </h4>
                <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg">
                  {(["cultural", "organic", "chemical"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setActiveRemediationTier(t)}
                      className={`px-2.5 py-0.5 text-[11px] font-semibold rounded capitalize transition-all ${
                        activeRemediationTier === t
                          ? "bg-white text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-xs text-foreground bg-slate-50 p-3 rounded-lg border leading-relaxed">
                {activeRemediationTier === "cultural" && (
                  <div>
                    <span className="font-bold text-emerald-800 block mb-0.5">🌱 Cultural Action:</span>
                    {activeModalScan.remediation?.cultural || "Practice routine sanitation and crop rotation."}
                  </div>
                )}
                {activeRemediationTier === "organic" && (
                  <div>
                    <span className="font-bold text-teal-800 block mb-0.5">🌿 Organic Control:</span>
                    {activeModalScan.remediation?.organic || "Apply neem oil or botanical extracts."}
                  </div>
                )}
                {activeRemediationTier === "chemical" && (
                  <div>
                    <span className="font-bold text-amber-900 block mb-0.5">🧪 Chemical Treatment:</span>
                    {activeModalScan.remediation?.chemical || "Use DA-registered insecticides/fungicides per label directions."}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => setActiveModalScan(null)} variant="outline" size="sm">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
