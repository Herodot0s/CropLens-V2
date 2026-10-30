"use client";

import * as React from "react";
import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
  Portal,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { toaster } from "./ui/toast";
import { useLanguage } from "./language-provider";
import {
  QueuedScan,
  BatchSyncProgress,
  getPendingScans,
  deleteScan,
  syncSingleScan,
  syncAllPending,
  subscribeToOfflineQueue,
  purgeCompletedScans,
  clearAllScans,
} from "@/lib/offline-queue";
import { cn } from "@/lib/utils";
import {
  Database,
  CloudUpload,
  RefreshCw,
  Trash2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Inbox,
  X,
  WifiOff,
} from "lucide-react";

export interface OfflineQueueDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OfflineQueueDrawer({ open, onOpenChange }: OfflineQueueDrawerProps) {
  const { t, language } = useLanguage();
  const [scans, setScans] = useState<QueuedScan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<BatchSyncProgress | null>(null);
  const [syncingScanId, setSyncingScanId] = useState<string | null>(null);

  const loadScans = useCallback(async () => {
    try {
      const items = await getPendingScans();
      setScans(items);
    } catch (err) {
      console.error("Failed to load queued scans:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadScans();
    }
  }, [open, loadScans]);

  useEffect(() => {
    const unsub = subscribeToOfflineQueue(() => {
      loadScans();
    });
    return unsub;
  }, [loadScans]);

  const eligibleCount = scans.filter(
    (s) => s.syncStatus === "pending" || s.syncStatus === "failed"
  ).length;

  const handleSyncAll = async () => {
    if (isSyncing || eligibleCount === 0) return;

    setIsSyncing(true);
    setSyncProgress({ total: eligibleCount, completed: 0, failed: 0 });

    try {
      const result = await syncAllPending((progress) => {
        setSyncProgress(progress);
      });

      if (result.synced > 0) {
        toaster.create({
          title: t("queue.syncSuccessTitle", "Batch Sync Complete"),
          description: t("queue.syncSuccessDesc", "Successfully synchronized pending diagnostic scans."),
          type: "success",
        });
      }

      if (result.failed > 0) {
        toaster.create({
          title: t("queue.syncFailedTitle", "Sync Warning"),
          description: t("queue.syncFailedDesc", "Some scans failed to sync. Tap to inspect or retry."),
          type: "error",
        });
      }
    } catch (err: any) {
      toaster.create({
        title: t("queue.syncFailedTitle", "Sync Warning"),
        description: err?.message || "Sync error",
        type: "error",
      });
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
      await loadScans();
    }
  };

  const handleRetrySingle = async (id: string) => {
    if (isSyncing || syncingScanId) return;

    setSyncingScanId(id);
    try {
      await syncSingleScan(id);
      toaster.create({
        title: t("queue.syncSuccessTitle", "Sync Complete"),
        description: t("queue.statusCompleted", "Synced to Cloud"),
        type: "success",
      });
    } catch (err: any) {
      toaster.create({
        title: t("queue.syncFailedTitle", "Sync Warning"),
        description: err?.message || "Failed to synchronize scan",
        type: "error",
      });
    } finally {
      setSyncingScanId(null);
      await loadScans();
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteScan(id);
      await loadScans();
    } catch (err) {
      console.error("Failed to delete queued scan:", err);
    }
  };

  const handlePurgeCompleted = async () => {
    try {
      const count = await purgeCompletedScans();
      await loadScans();
      if (count > 0) {
        toaster.create({
          title: t("queue.purgeSuccess", "Purged completed scans"),
          description: `${count} ${t("queue.itemsRemoved", "items removed from queue")}`,
          type: "info",
        });
      }
    } catch (err) {
      console.error("Failed to purge completed scans:", err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm(t("queue.confirmClearAll", "Clear all queued scans? This cannot be undone."))) return;
    try {
      await clearAllScans();
      await loadScans();
    } catch (err) {
      console.error("Failed to clear queue:", err);
    }
  };

  const renderStatusBadge = (status: QueuedScan["syncStatus"]) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="warning" className="text-[10px] py-0 px-2 font-semibold">
            {t("queue.statusPending", "Pending Sync")}
          </Badge>
        );
      case "syncing":
        return (
          <Badge variant="secondary" className="text-[10px] py-0 px-2 font-semibold animate-pulse">
            {t("queue.statusSyncing", "Syncing Now")}
          </Badge>
        );
      case "completed":
        return (
          <Badge variant="success" className="text-[10px] py-0 px-2 font-semibold">
            {t("queue.statusCompleted", "Synced to Cloud")}
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" className="text-[10px] py-0 px-2 font-semibold">
            {t("queue.statusFailed", "Sync Failed")}
          </Badge>
        );
      default:
        return null;
    }
  };

  const formatTimestamp = (ts: number) => {
    try {
      return new Date(ts).toLocaleString(language === "fil" ? "fil-PH" : "en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return new Date(ts).toISOString();
    }
  };

  const formatCropContext = (crop: string) => {
    if (!crop || crop === "auto") return t("crop.auto", "Auto-Detect");
    const lower = crop.toLowerCase();
    if (lower === "tomato") return t("crop.tomato", "Tomato");
    if (lower === "eggplant") return t("crop.eggplant", "Eggplant");
    if (lower === "okra") return t("crop.okra", "Okra");
    return crop;
  };

  const progressPercent =
    syncProgress && syncProgress.total > 0
      ? Math.round(((syncProgress.completed + syncProgress.failed) / syncProgress.total) * 100)
      : 0;

  return (
    <DialogRoot
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
    >
      <Portal>
        <DialogBackdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPositioner
          variant="drawer"
          className="fixed inset-0 z-50 flex justify-end p-0 sm:p-0 overflow-hidden items-stretch"
        >
          <DialogContent
            variant="drawer"
            className={cn(
              "relative z-50 h-full h-[100dvh] w-full max-w-full sm:max-w-md border-l border-border bg-card p-5 sm:p-6 shadow-2xl flex flex-col rounded-none sm:rounded-l-2xl overflow-hidden",
              "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right duration-300 ease-in-out"
            )}
          >
            {/* Header */}
            <div className="pb-4 border-b border-border/80 shrink-0">
              <div className="flex items-center justify-between pr-12">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                      {t("queue.title", "Offline Diagnosis Queue")}
                    </DialogTitle>
                  </div>
                </div>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                {t(
                  "queue.subtitle",
                  "Diagnoses captured without internet connection, stored locally on your device."
                )}
              </DialogDescription>

              {/* Sync All Now Action */}
              <div className="mt-3.5 space-y-2">
                <Button
                  size="default"
                  onClick={handleSyncAll}
                  disabled={isSyncing || eligibleCount === 0}
                  className="w-full gap-2 shadow-sm font-semibold min-h-[48px] text-sm"
                >
                  {isSyncing ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" />
                  )}
                  <span>
                    {isSyncing
                      ? t("queue.syncing", "Syncing...")
                      : t("queue.syncAll", "Sync All Now")}
                  </span>
                  {eligibleCount > 0 && !isSyncing && (
                    <Badge
                      variant="secondary"
                      className="ml-1 text-[10px] px-1.5 py-0 bg-white/20 text-white"
                    >
                      {eligibleCount}
                    </Badge>
                  )}
                </Button>

                {scans.length > 0 && !isSyncing && (
                  <div className="flex items-center justify-between px-1 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={handlePurgeCompleted}
                      className="min-h-[48px] px-2.5 py-3 text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 transition-colors font-medium flex items-center"
                    >
                      {t("queue.purgeCompleted", "Purge Synced")}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="min-h-[48px] px-2.5 py-3 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors font-medium flex items-center"
                    >
                      {t("queue.clearAll", "Clear All")}
                    </button>
                  </div>
                )}

                {/* Batch Sync Progress Display */}
                {isSyncing && syncProgress && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        {t("queue.syncing", "Syncing...")}{" "}
                        {syncProgress.completed + syncProgress.failed} / {syncProgress.total}
                      </span>
                      <span className="font-semibold text-foreground">{progressPercent}%</span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                  </div>
                )}
              </div>

              <DialogCloseTrigger
                className="absolute right-3 top-3 sm:right-4 sm:top-4 min-h-[48px] min-w-[48px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                aria-label={t("common.close", "Close")}
              />
            </div>

            {/* Body: Scrollable Queued Items */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mb-2" />
                  <span className="text-xs">{t("common.loading", "Loading...")}</span>
                </div>
              ) : scans.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center px-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3 text-muted-foreground">
                    <Inbox className="h-6 w-6" />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {t("queue.emptyTitle", "Offline Queue is Empty")}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-[260px] leading-relaxed">
                    {t(
                      "queue.emptyDesc",
                      "Foliar captures snapped while offline will be stored locally and queued for ambient synchronization."
                    )}
                  </p>
                </div>
              ) : (
                scans.map((scan) => {
                  const isItemSyncing = syncingScanId === scan.id || scan.syncStatus === "syncing";
                  const canRetry = scan.syncStatus === "pending" || scan.syncStatus === "failed";

                  return (
                    <div
                      key={scan.id}
                      className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card/60 hover:bg-card transition-colors shadow-sm"
                    >
                      {/* Thumbnail Preview */}
                      <div className="relative h-16 w-16 rounded-lg overflow-hidden border border-border/80 bg-muted shrink-0 flex items-center justify-center">
                        {scan.previewUrl ? (
                          <img
                            src={scan.previewUrl}
                            alt="Queued foliar scan"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <WifiOff className="h-6 w-6 text-muted-foreground/60" />
                        )}
                      </div>

                      {/* Meta & Status Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 px-1.5 font-medium border-slate-300 dark:border-slate-700 truncate"
                          >
                            {formatCropContext(scan.cropContext)}
                          </Badge>
                          {renderStatusBadge(scan.syncStatus)}
                        </div>

                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1.5">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{formatTimestamp(scan.createdAt)}</span>
                          {scan.retryCount > 0 && (
                            <span className="text-[10px] text-amber-600 font-semibold ml-1">
                              ({scan.retryCount}x)
                            </span>
                          )}
                        </div>

                        {scan.errorMessage && scan.syncStatus === "failed" && (
                          <p className="text-[11px] text-destructive flex items-center gap-1 mt-1 font-medium truncate">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span className="truncate">{scan.errorMessage}</span>
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0 self-center">
                        {canRetry && (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleRetrySingle(scan.id)}
                            disabled={isSyncing || isItemSyncing}
                            aria-label={t("queue.retry", "Retry Sync")}
                            title={t("queue.retry", "Retry Sync")}
                            className="min-h-[48px] min-w-[48px] h-12 w-12 sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 rounded-lg"
                          >
                            <RefreshCw
                              className={cn(
                                "h-4 w-4 text-foreground",
                                isItemSyncing && "animate-spin text-primary"
                              )}
                            />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(scan.id)}
                          disabled={isItemSyncing}
                          aria-label={t("queue.delete", "Delete Capture")}
                          title={t("queue.delete", "Delete Capture")}
                          className="min-h-[48px] min-w-[48px] h-12 w-12 sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 rounded-lg text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}
