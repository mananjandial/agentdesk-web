"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

type Session = {
  id: string;
  goal: string;
  status: string;
};

export function SessionSidebar() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();

  async function loadSessions() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/sessions`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Failed to load sessions: ${res.status}`);
      }
      const data = (await res.json()) as Session[];
      // newest first
      setSessions(data.slice().reverse());
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  return (
    <aside className="h-screen bg-slate-950 border-r border-slate-800 flex flex-col">
      <div className="px-4 py-3 border-b border-slate-800">
        <Link href="/" className="block">
          <div className="text-sm font-semibold text-slate-100">
            AgentDesk
          </div>
          <div className="text-[11px] text-slate-500">
            AI research assistant
          </div>
        </Link>
      </div>

      <div className="px-3 py-2 flex items-center justify-between border-b border-slate-800">
        <span className="text-[11px] font-medium text-slate-400">
          Sessions
        </span>
        <button
          onClick={loadSessions}
          disabled={loading}
          className="text-[10px] px-2 py-1 rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "…" : "Refresh"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {error && (
          <div className="text-[10px] text-rose-300 px-2 py-1">
            {error}
          </div>
        )}

        {sessions.length === 0 && !loading && (
          <div className="text-[11px] text-slate-500 px-2 py-1">
            No sessions yet.
          </div>
        )}

        {sessions.map((s) => {
          const href = `/sessions/${s.id}`;
          const isActive = pathname === href;
          return (
            <Link
              key={s.id}
              href={href}
              className={[
                "block rounded-md px-2 py-2 text-[11px] border",
                isActive
                  ? "bg-sky-900/50 border-sky-500/60 text-sky-100"
                  : "bg-slate-900/60 border-slate-800 text-slate-200 hover:bg-slate-800",
              ].join(" ")}
            >
              <div className="truncate font-medium">
                {s.goal || "(no goal)"}
              </div>
              <div className="flex justify-between mt-0.5 text-[10px] text-slate-400">
                <span>{s.status}</span>
                <span className="font-mono">{s.id.slice(0, 8)}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="px-3 py-2 border-t border-slate-800 text-[10px] text-slate-500">
        <div>Tip:</div>
        <div>Create new sessions on the main page.</div>
      </div>
    </aside>
  );
}
