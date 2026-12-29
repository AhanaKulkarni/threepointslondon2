"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Users, Download, RefreshCw, Search, ShieldCheck } from "lucide-react";

interface RegisteredUser {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: "admin" | "member";
  provider: string | null;
  email_verified: boolean | null;
  created_at: string;
  last_sign_in_at: string | null;
}

export default function UsersDirectoryPanel() {
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", { credentials: "include" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Could not load registered users.");
        return;
      }
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch {
      setError("Network error while loading users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        (u.full_name || "").toLowerCase().includes(q)
    );
  }, [users, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-xl text-navy flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo" />
            Users &amp; Sign-Ups ({users.length})
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Synced automatically from Google Sign-In via Supabase. Export as CSV to import directly into Google Sheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-hairline rounded-md text-xs font-bold text-navy hover:bg-surface cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <a
            href="/api/admin/users?format=csv"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-navy hover:bg-indigo text-white rounded-md text-xs font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full bg-white border border-hairline rounded-md pl-9 pr-3 py-2 text-xs text-ink focus:outline-none focus:border-navy"
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-muted">Loading users...</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center bg-surface border border-dashed border-hairline rounded-xl text-sm text-muted">
          No registered users match your search.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white border border-hairline rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-hairline text-[10px] font-black uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Signed Up</th>
                <th className="px-4 py-3">Last Sign In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-surface/40">
                  <td className="px-4 py-3 font-semibold text-navy">
                    <div className="flex items-center gap-2">
                      {u.avatar_url ? (
                        <img
                          src={u.avatar_url}
                          alt={u.full_name || u.email}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-navy text-white text-[10px] font-black flex items-center justify-center">
                          {(u.full_name || u.email).charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span>{u.full_name || "—"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink">{u.email}</td>
                  <td className="px-4 py-3">
                    {u.role === "admin" ? (
                      <span className="inline-flex items-center gap-1 bg-ember/10 text-ember border border-ember/30 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                        <ShieldCheck className="w-3 h-3" />
                        Admin
                      </span>
                    ) : (
                      <span className="bg-surface text-muted text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                        Member
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-muted">{u.provider || "google"}</td>
                  <td className="px-4 py-3 text-muted">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
