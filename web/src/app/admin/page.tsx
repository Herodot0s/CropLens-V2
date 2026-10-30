"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate, formatPercent } from "@/lib/utils";
import {
  Shield,
  LayoutDashboard,
  Sprout,
  Users,
  AlertTriangle,
  Leaf,
  Activity,
  ArrowRight,
  Camera,
  Terminal,
} from "lucide-react";

interface TelemetryData {
  totalScans: number;
  totalUsers: number;
  totalFarmers: number;
  cropDistribution: { crop: string; count: number }[];
  conditionFrequency: { condition: string; crop: string; count: number }[];
  recentScans: any[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<TelemetryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadTelemetry() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setErrorMsg("Please sign in with your campus administrator account.");
          setLoading(false);
          return;
        }

        const res = await fetch("/api/admin/telemetry", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (res.status === 403) {
          setErrorMsg("Access Denied: Your account does not have campus administrator privileges.");
          setLoading(false);
          return;
        }

        if (!res.ok) {
          throw new Error("Failed to load campus telemetry");
        }

        const json = await res.json();
        setData(json.telemetry);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to load telemetry");
      } finally {
        setLoading(false);
      }
    }

    loadTelemetry();
  }, []);

  if (loading) {
    return (
      <div className="container py-12 text-center text-sm text-muted-foreground">
        Loading campus diagnostic telemetry...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="container py-12 max-w-md text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <Shield className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold">Admin Portal Restricted</h2>
        <p className="text-xs text-muted-foreground">{errorMsg}</p>
        <Link href="/scan">
          <Button size="sm" variant="outline">
            Return to Leaf Scanner
          </Button>
        </Link>
      </div>
    );
  }

  const maxConditionCount =
    data && data.conditionFrequency.length > 0
      ? Math.max(...data.conditionFrequency.map((c) => c.count))
      : 1;

  return (
    <div className="container py-6 max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="success" className="gap-1 text-[10px]">
              <Shield className="h-3 w-3" /> Campus Administrator
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-foreground">
            QCU Urban Farming Diagnostic Telemetry
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time aggregate pathology surveillance across campus vegetable plots.
          </p>
        </div>

        <Link href="/scan">
          <Button size="sm" className="gap-1.5 self-start sm:self-auto">
            <Camera className="h-4 w-4" /> Open Scanner
          </Button>
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-emerald-100 bg-white">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs uppercase font-bold text-muted-foreground flex items-center justify-between">
              <span>Total Foliar Scans</span>
              <Activity className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-3xl font-black text-foreground">
              {data?.totalScans ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Processed across Tomato, Eggplant, and Okra plots
          </CardContent>
        </Card>

        <Card className="border-emerald-100 bg-white">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs uppercase font-bold text-muted-foreground flex items-center justify-between">
              <span>Urban Farmers</span>
              <Users className="h-4 w-4 text-teal-600" />
            </CardDescription>
            <CardTitle className="text-3xl font-black text-foreground">
              {data?.totalFarmers ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Active students and community handlers registered
          </CardContent>
        </Card>

        <Card className="border-emerald-100 bg-white">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs uppercase font-bold text-muted-foreground flex items-center justify-between">
              <span>Total Accounts</span>
              <Shield className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-3xl font-black text-foreground">
              {data?.totalUsers ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Includes administrators and campus researchers
          </CardContent>
        </Card>
      </div>

      {/* Grid: Crop Distribution & Disease Frequency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Crop Distribution */}
        <Card className="border-emerald-100 bg-white shadow-sm">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Leaf className="h-4 w-4 text-primary" /> Scans by Crop Species
            </CardTitle>
            <CardDescription className="text-xs">
              Relative volume of leaf diagnoses per target crop.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-3">
            {data?.cropDistribution && data.cropDistribution.length > 0 ? (
              data.cropDistribution.map((item, idx) => {
                const total = data.totalScans || 1;
                const pct = (item.count / total) * 100;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{item.crop}</span>
                      <span className="text-muted-foreground">
                        {item.count} scans ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <Progress value={pct} indicatorColor="bg-primary" className="h-2" />
                  </div>
                );
              })
            ) : (
              <div className="text-xs text-muted-foreground">No crop telemetry available yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Condition Frequency */}
        <Card className="border-emerald-100 bg-white shadow-sm">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Prevalent Foliar Conditions
            </CardTitle>
            <CardDescription className="text-xs">
              Most diagnosed diseases and pests detected in campus plots.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-2.5">
            {data?.conditionFrequency && data.conditionFrequency.length > 0 ? (
              data.conditionFrequency.map((cond, idx) => {
                const barVal = (cond.count / maxConditionCount) * 100;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-foreground truncate max-w-[200px]">
                        {cond.condition}
                      </span>
                      <Badge variant="secondary" className="text-[10px] py-0 px-1.5 ml-2">
                        {cond.crop} &bull; {cond.count}
                      </Badge>
                    </div>
                    <Progress value={barVal} indicatorColor="bg-amber-500" className="h-1.5" />
                  </div>
                );
              })
            ) : (
              <div className="text-xs text-muted-foreground">No disease telemetry recorded yet.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Campus Scans Stream */}
      <Card className="border-emerald-100 bg-white shadow-sm">
        <CardHeader className="p-5 pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-600" /> Recent Campus Scans Feed
          </CardTitle>
          <CardDescription className="text-xs">
            Live stream of leaf examinations submitted by campus farmers.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {data?.recentScans && data.recentScans.length > 0 ? (
            <div className="divide-y divide-border">
              {data.recentScans.map((scan) => (
                <div key={scan.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 shrink-0 rounded-lg overflow-hidden bg-slate-100 border">
                      {scan.imageUrl ? (
                        <img
                          src={scan.imageUrl}
                          alt={scan.predictedCondition}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                          <Leaf className="h-4 w-4 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">
                        {scan.predictedCondition}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        By {scan.user?.fullName || scan.user?.email || "Urban Farmer"} &bull;{" "}
                        {formatDate(scan.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="secondary" className="text-[10px]">
                      {scan.predictedCrop}
                    </Badge>
                    <span className="text-xs font-bold text-emerald-800">
                      {formatPercent(scan.confidence)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground py-4 text-center">
              No recent scans recorded.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Credential Recovery Countermeasure Box */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-4 text-xs text-muted-foreground space-y-2">
        <div className="flex items-center gap-2 font-bold text-foreground">
          <Terminal className="h-4 w-4 text-slate-700" /> Admin Credential Recovery Countermeasure (ADR-0021)
        </div>
        <p className="text-[11px] leading-relaxed">
          If the predefined campus administrator password is ever forgotten, execute the secure reset countermeasure directly from the terminal using the Supabase Service Role key:
        </p>
        <pre className="rounded-lg bg-slate-800 p-2.5 text-[11px] text-emerald-400 font-mono overflow-x-auto">
          npx tsx scripts/reset-admin.ts admin@qcu.edu.ph &lt;new_password&gt;
        </pre>
      </div>
    </div>
  );
}
