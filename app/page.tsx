import React from "react";
import { SessionsPanel } from "../components/SessionsPanel";

type HealthResponse = {
  status: string;
  app: string;
};

async function getHealth(): Promise<HealthResponse | null> {
  const baseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

  try {
    const res = await fetch(`${baseUrl}/health`, {
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("Health check failed:", res.status, await res.text());
      return null;
    }

    return res.json();
  } catch (err) {
    console.error("Health check error:", err);
    return null;
  }
}

export default async function Home() {
  const health = await getHealth();
  const isOk = health?.status === "ok";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold mb-2">
          AgentDesk <span className="text-sky-400">Dashboard</span>
        </h1>
        <p className="text-sm text-slate-400 mb-6">
          FastAPI + Azure OpenAI + Next.js RAG playground.
        </p>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-700 shadow-lg p-5 mb-6">
          <div className="space-y-3 mb-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Backend</span>
              <span
                className={[
                  "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs border",
                  isOk
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/40"
                    : "bg-rose-500/10 text-rose-300 border-rose-500/40",
                ].join(" ")}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                {isOk ? "Connected" : "Offline"}
              </span>
            </div>

            <div className="text-xs text-slate-400 space-y-1">
              <div>
                <span className="font-mono text-slate-300">API:</span>{" "}
                {process.env.NEXT_PUBLIC_API_BASE_URL}
              </div>
              <div>
                <span className="font-mono text-slate-300">Service:</span>{" "}
                {health?.app ?? "No response from backend"}
              </div>
            </div>

            {!isOk && (
              <p className="mt-3 text-xs text-rose-300">
                Make sure <code>uvicorn app.main:app --reload</code> is running
                on port 8000.
              </p>
            )}
          </div>
        </div>

        <SessionsPanel />
      </div>
    </main>
  );
}
