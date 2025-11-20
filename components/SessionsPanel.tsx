"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";



type Session = {
  id: string;
  goal: string;
  description?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  plan?: string | null;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

export function SessionsPanel() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [goal, setGoal] = useState("");
  const [description, setDescription] = useState("");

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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!goal.trim()) return;

    setCreating(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          goal: goal.trim(),
          description: description.trim() || null,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to create session: ${res.status} ${text}`);
      }

      const created = (await res.json()) as Session;
      // prepend new session
      setSessions((prev) => [created, ...prev]);
      setGoal("");
      setDescription("");
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to create session");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mt-8 border-t border-slate-700 pt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-slate-100">
          Sessions
        </h2>
        <button
          onClick={loadSessions}
          className="text-xs px-2 py-1 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 transition"
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <form
        onSubmit={handleCreate}
        className="mb-4 space-y-2 bg-slate-900/60 border border-slate-700 rounded-xl p-3"
      >
        <div className="text-xs text-slate-400 mb-1">
          Create a new AgentDesk session (backend will auto-generate a plan).
        </div>
        <input
          className="w-full rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-sm outline-none focus:border-sky-500"
          placeholder="Goal (e.g. Compare vector DBs for a small RAG app)"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <textarea
          className="w-full rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-sm outline-none focus:border-sky-500 min-h-[60px]"
          placeholder="Optional description / extra context"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button
          type="submit"
          disabled={creating || !goal.trim()}
          className="text-xs px-3 py-2 rounded-md bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 transition"
        >
          {creating ? "Creating..." : "Create Session"}
        </button>
        {error && (
          <div className="text-xs text-rose-300 mt-1">
            {error}
          </div>
        )}
      </form>

      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {sessions.length === 0 && !loading && (
          <div className="text-xs text-slate-500">
            No sessions yet. Create one above.
          </div>
        )}
        {sessions.map((s) => (
          <Link
            href={`/sessions/${s.id}`}
            key={s.id}
            className="block rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs hover:bg-slate-800 transition"
          >

            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="font-medium text-slate-100 truncate">
                {s.goal}
              </div>
              <span
                className={
                  "px-2 py-0.5 rounded-full border " +
                  (s.status === "planned"
                    ? "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
                    : s.status === "processed"
                      ? "border-sky-500/40 text-sky-300 bg-sky-500/10"
                      : s.status === "failed"
                        ? "border-rose-500/40 text-rose-300 bg-rose-500/10"
                        : "border-slate-600 text-slate-300 bg-slate-700/40")
                }
              >
                {s.status}
              </span>
            </div>
            {s.description && (
              <div className="text-slate-400 mb-1">
                {s.description}
              </div>
            )}
            {s.plan && (
              <details className="mt-1">
                <summary className="cursor-pointer text-sky-300">
                  View plan
                </summary>
                <pre className="mt-1 whitespace-pre-wrap text-slate-300">
                  {s.plan}
                </pre>
              </details>
            )}
            <div className="mt-1 text-[10px] text-slate-500">
              id: <span className="font-mono">{s.id}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
