// app/sessions/[id]/page.tsx
import React from "react";
import { SessionWorkspace } from "../../../components/SessionWorkspace";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

async function getSession(sessionId: string) {
  const res = await fetch(`${API_BASE}/api/sessions/${sessionId}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

type PageProps = {
  params: Promise<{ id: string }>; // <-- params is a Promise in this Next.js version
};

export default async function SessionPage({ params }: PageProps) {
  // ✅ unwrap the Promise before using params.id
  const { id } = await params;

  const session = await getSession(id);

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-50 p-10">
        <h1 className="text-2xl font-semibold mb-2">Session Not Found</h1>
        <p className="text-slate-400">
          No session found with ID <span className="font-mono">{id}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 p-8">
      <h1 className="text-3xl font-semibold">
        Session <span className="text-sky-400">#{session.id.slice(0, 8)}</span>
      </h1>

      <div className="mt-4 p-4 rounded-xl bg-slate-900 border border-slate-700">
        <div className="text-xl text-slate-200 font-medium">{session.goal}</div>
        {session.description && (
          <p className="mt-1 text-slate-400">{session.description}</p>
        )}

        <div className="mt-2 text-xs">
          <span className="text-sky-300 font-bold">Status:</span>{" "}
          {session.status}
        </div>

        {session.plan && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sky-400">
              View Plan
            </summary>
            <pre className="mt-1 whitespace-pre-wrap text-sm text-slate-300">
              {session.plan}
            </pre>
          </details>
        )}
      </div>

      <div className="mt-8">
        <SessionWorkspace sessionId={session.id} />
      </div>
    </div>
  );
}
