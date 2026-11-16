"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAdminSession } from "@/components/admin/admin-shell";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toaster } from "@/components/ui/toast";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

interface ManagedUserRecord {
  id: string;
  email: string;
  fullName: string | null;
  role: "urban_farmer" | "admin" | string;
  status: "active" | "suspended" | string;
  createdAt: string;
  _count: {
    scans: number;
    reviewsAuthored: number;
  };
}

export default function AdminUsersPage() {
  const { accessToken } = useAdminSession();

  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [activeAdminCount, setActiveAdminCount] = useState(0);
  const [currentAdminId, setCurrentAdminId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("role", roleFilter);
      params.set("status", statusFilter);
      if (debouncedQuery) params.set("q", debouncedQuery);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load campus accounts.");
      }
      setUsers(data.users || []);
      setActiveAdminCount(data.meta?.activeAdminCount ?? 0);
      setCurrentAdminId(data.meta?.currentAdminId ?? "");
    } catch (err: any) {
      setError(err.message || "Failed to load campus accounts.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, roleFilter, statusFilter, debouncedQuery]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handlePatchUser = async (
    target: ManagedUserRecord,
    payload: { role?: "urban_farmer" | "admin"; status?: "active" | "suspended" }
  ) => {
    if (!accessToken) return;
    setUpdatingId(target.id);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Account update rejected.");
      }

      toaster.create({
        title: "Account updated",
        description: `Updated ${target.email}. Action logged to audit trail.`,
        type: "success",
      });
      await loadUsers();
    } catch (err: any) {
      toaster.create({
        title: "Update blocked",
        description: err.message || "Unable to modify account.",
        type: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink/70">
            <Users className="h-4 w-4" />
            <span>Campus Governance</span>
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            User Accounts & Roles
          </h2>
          <p className="font-sans text-sm text-ink/75">
            Promote campus administrators or suspend compromised accounts. Protected by the Last-Admin Guardrail ({activeAdminCount} active{" "}
            {activeAdminCount === 1 ? "admin" : "admins"}).
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={loadUsers}
          disabled={loading}
          className="gap-2 min-h-[48px] px-4 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Filter Controls */}
      <div className="rounded-xs border border-hairline bg-canvas p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter by name or email..."
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xs border border-field-border bg-canvas text-sm text-ink placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-ink/20"
          />
        </div>

        <select
          aria-label="Filter Role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="min-h-[48px] px-3.5 rounded-xs border border-field-border bg-canvas text-sm text-ink"
        >
          <option value="all">All Roles</option>
          <option value="urban_farmer">Urban Farmer</option>
          <option value="admin">Admin</option>
        </select>

        <select
          aria-label="Filter Account Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[48px] px-3.5 rounded-xs border border-field-border bg-canvas text-sm text-ink"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xs border border-destructive/40 bg-destructive/5 p-4 flex items-center gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Accounts Table */}
      <div className="rounded-xs border border-hairline bg-canvas overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas-soft font-mono text-xs uppercase tracking-wider text-ink/75">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Scans</th>
                <th className="py-3 px-4">Reviews</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-ink/70">
                    Loading campus accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-ink/70">
                    No user accounts match the current filters.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isSelf = user.id === currentAdminId;
                  const isActiveAdmin =
                    user.role === "admin" && user.status === "active";
                  const isLastActiveAdmin = isActiveAdmin && activeAdminCount <= 1;
                  const busy = updatingId === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-canvas-tint/50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink flex items-center gap-2">
                          <span>{user.fullName || "Unnamed Account"}</span>
                          {isSelf && (
                            <Badge variant="outline" className="font-mono text-xs border-hairline">
                              You
                            </Badge>
                          )}
                        </div>
                        <div className="font-mono text-xs text-ink/70">
                          {user.email}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={user.role === "admin" ? "default" : "secondary"}
                          className="font-mono text-xs"
                        >
                          {user.role === "admin" ? "Admin" : "Urban Farmer"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={user.status === "suspended" ? "destructive" : "success"}
                          className="font-mono text-xs"
                        >
                          {user.status === "suspended" ? "Suspended" : "Active"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-ink">
                        <Link
                          href={`/admin/scans?q=${encodeURIComponent(user.email)}`}
                          className="underline underline-offset-4 hover:text-brand-mark"
                        >
                          {user._count?.scans ?? 0}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-ink">
                        {user._count?.reviewsAuthored ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-ink/75">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={
                              busy ||
                              (user.role === "admin" && isLastActiveAdmin)
                            }
                            onClick={() =>
                              handlePatchUser(user, {
                                role: user.role === "admin" ? "urban_farmer" : "admin",
                              })
                            }
                            className="min-h-[42px] px-3 gap-1.5 border-hairline bg-canvas hover:bg-canvas-soft rounded-xs text-xs"
                          >
                            {user.role === "admin" ? (
                              <>
                                <ShieldOff className="h-3.5 w-3.5" />
                                <span>Set Urban Farmer</span>
                              </>
                            ) : (
                              <>
                                <Shield className="h-3.5 w-3.5" />
                                <span>Promote to Admin</span>
                              </>
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant={user.status === "suspended" ? "outline" : "destructive"}
                            disabled={
                              busy ||
                              isSelf ||
                              (user.status === "active" && isLastActiveAdmin)
                            }
                            onClick={() =>
                              handlePatchUser(user, {
                                status: user.status === "suspended" ? "active" : "suspended",
                              })
                            }
                            className="min-h-[42px] px-3 gap-1.5 rounded-xs text-xs"
                          >
                            {user.status === "suspended" ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Reactivate</span>
                              </>
                            ) : (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                <span>Suspend</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
