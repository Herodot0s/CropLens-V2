"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useAdminSession } from "@/components/admin/admin-shell";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  RefreshCw,
  Search,
} from "lucide-react";

interface AuditLogEntry {
  id: string;
  actorId: string;
  actor: {
    id: string;
    fullName: string | null;
    email: string;
  };
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: any;
  createdAt: string;
}

function getActionBadgeProps(action: string): {
  label: string;
  variant: "default" | "secondary" | "warning" | "destructive" | "success" | "outline";
} {
  switch (action) {
    case "scan.reviewed":
      return { label: "Scan Reviewed", variant: "default" };
    case "user.role_changed":
      return { label: "Role Changed", variant: "warning" };
    case "user.suspended":
      return { label: "Account Suspended", variant: "destructive" };
    case "user.reactivated":
      return { label: "Account Reactivated", variant: "success" };
    default:
      return { label: action, variant: "outline" };
  }
}

export default function AdminAuditLogPage() {
  const { accessToken } = useAdminSession();

  const [actionFilter, setActionFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 30,
    totalCount: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadLogs = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("action", actionFilter);
      params.set("page", String(page));
      params.set("pageSize", "30");
      if (debouncedQuery) params.set("q", debouncedQuery);

      const res = await fetch(`/api/admin/audit?${params.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load admin action log.");
      }
      setLogs(data.logs || []);
      setPagination(
        data.pagination || {
          page,
          pageSize: 30,
          totalCount: (data.logs || []).length,
          totalPages: 1,
        }
      );
    } catch (err: any) {
      setError(err.message || "Failed to load admin action log.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, actionFilter, page, debouncedQuery]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <section className="space-y-6">
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink/70">
            <ClipboardList className="h-4 w-4" />
            <span>Administrative Traceability</span>
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Admin Action Log
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Append-only audit trail recording every scan pathology review, role modification, and account status change.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={loadLogs}
          disabled={loading}
          className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="rounded-xs border border-hairline bg-canvas p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="h-4 w-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search summary, target ID, or admin email..."
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xs border border-field-border bg-canvas text-sm text-ink placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-ink/20"
          />
        </div>

        <select
          aria-label="Filter Action Type"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-[48px] px-3.5 rounded-xs border border-field-border bg-canvas text-sm text-ink"
        >
          <option value="all">All Actions</option>
          <option value="scan.reviewed">Scan Reviews</option>
          <option value="user.role_changed">Role Changes</option>
          <option value="suspensions">Suspensions & Reactivations</option>
          <option value="user.suspended">Suspensions Only</option>
          <option value="user.reactivated">Reactivations Only</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Log Table */}
      <div className="rounded-xs border border-hairline bg-canvas overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas-soft font-mono text-xs uppercase tracking-wider text-ink/75">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-ink/70">
                    Loading audit log entries...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-ink/70">
                    No administrative actions recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => {
                  const badge = getActionBadgeProps(entry.action);
                  return (
                    <tr key={entry.id} className="hover:bg-canvas-tint/50">
                      <td className="py-3 px-4 font-mono text-xs text-ink/80 whitespace-nowrap">
                        {formatDate(entry.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink text-xs">
                          {entry.actor?.fullName || "Administrator"}
                        </div>
                        <div className="font-mono text-xs text-ink/65">
                          {entry.actor?.email || entry.actorId}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant={badge.variant} className="font-mono text-xs">
                          {badge.label}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-ink/75 whitespace-nowrap">
                        {entry.targetType}: {entry.targetId.slice(0, 12)}…
                      </td>
                      <td className="py-3 px-4 text-sm text-ink">
                        {entry.summary}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-hairline bg-canvas-soft px-4 py-3 flex items-center justify-between gap-4">
          <span className="font-mono text-xs text-ink/75">
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalCount} events)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-3.5 gap-1 border-hairline bg-canvas rounded-xs text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[44px] px-3.5 gap-1 border-hairline bg-canvas rounded-xs text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
