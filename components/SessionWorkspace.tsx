"use client";

import React, { useEffect, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

type Document = {
  id: string;
  session_id: string;
  filename: string;
  content_type: string;
  stored_path: string;
  created_at: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  // optional: store summarized sources
  sourcesSummary?: string;
};


type Props = {
  sessionId: string;
};

export function SessionWorkspace({ sessionId }: Props) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [processing, setProcessing] = useState(false);
  const [embedding, setEmbedding] = useState(false);
  const [lastProcessMessage, setLastProcessMessage] = useState<string | null>(null);
  const [lastEmbedMessage, setLastEmbedMessage] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [urlInput, setUrlInput] = useState("");
  const [addingUrls, setAddingUrls] = useState(false);




  async function loadDocuments() {
    setLoadingDocs(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/sessions/${sessionId}/documents`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error(`Failed to load documents: ${res.status}`);
      }
      const data = (await res.json()) as Document[];
      // newest first
      setDocuments(data.slice().reverse());
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to load documents");
    } finally {
      setLoadingDocs(false);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, [sessionId]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(
          `${API_BASE}/api/sessions/${sessionId}/documents`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!res.ok) {
          const text = await res.text();
          throw new Error(
            `Upload failed for ${file.name}: ${res.status} ${text}`
          );
        }
      }

      // reload documents after upload
      await loadDocuments();
      e.target.value = "";
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to upload file(s)");
    } finally {
      setUploading(false);
    }
  }
  // ///////
  async function handleProcess() {
    setProcessing(true);
    setError(null);
    setLastProcessMessage(null);

    try {
      const res = await fetch(
        `${API_BASE}/api/sessions/${sessionId}/process`,
        {
          method: "POST",
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Process failed: ${res.status} ${text}`);
      }

      const chunks = await res.json();
      setLastProcessMessage(
        `Processed documents into ${chunks.length} chunk(s).`
      );
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to process documents");
    } finally {
      setProcessing(false);
    }
  }
  async function handleEmbed() {
    setEmbedding(true);
    setError(null);
    setLastEmbedMessage(null);

    try {
      const res = await fetch(
        `${API_BASE}/api/sessions/${sessionId}/embed`,
        {
          method: "POST",
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Embed failed: ${res.status} ${text}`);
      }

      const chunks = await res.json();
      setLastEmbedMessage(
        `Generated embeddings for ${chunks.length} chunk(s).`
      );
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to generate embeddings");
    } finally {
      setEmbedding(false);
    }


  }

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = chatInput.trim();
    if (!q) return;

    setChatLoading(true);
    setError(null);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: q,
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");

    try {
      const res = await fetch(
        `${API_BASE}/api/sessions/${sessionId}/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ query: q }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Chat failed: ${res.status} ${text}`);
      }

      const data = await res.json() as {
        answer: string;
        sources: {
          index: number;
          score: number;
        }[];
      };

      const sourcesSummary =
        data.sources && data.sources.length
          ? data.sources
            .map(
              (s: any) =>
                `[chunk ${s.index}, score=${s.score?.toFixed?.(3) ?? "?"}]`
            )
            .join(", ")
          : "No specific chunks cited.";

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: data.answer,
        sourcesSummary,
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Chat request failed");
    } finally {
      setChatLoading(false);
    }
  }

  // for fetching the weburls:
  async function handleAddUrls(e: React.FormEvent) {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;

    // Support multiple URLs separated by newlines or commas
    const urls = raw
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    if (urls.length === 0) return;

    setAddingUrls(true);
    setError(null);

    try {
      const res = await fetch(
        `${API_BASE}/api/sessions/${sessionId}/web`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ urls }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Adding URLs failed: ${res.status} ${text}`);
      }

      await res.json(); // we don't need the result details right now
      setUrlInput("");
      await loadDocuments(); // refresh list
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to add URLs");
    } finally {
      setAddingUrls(false);
    }
  }





  return (
    <div className="mt-6 space-y-6">
      {/* Upload card */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Documents
          </h2>
          <button
            type="button"
            onClick={loadDocuments}
            disabled={loadingDocs}
            className="text-[11px] px-2 py-1 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-60"
          >
            {loadingDocs ? "Refreshing..." : "Refresh"}
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Upload PDFs or text files for this session. They will be processed,
          chunked, embedded and used for RAG chat.
        </p>

        <label className="inline-flex items-center justify-center px-3 py-2 rounded-md border border-dashed border-slate-600 bg-slate-900 hover:bg-slate-800 cursor-pointer text-xs text-slate-200">
          <input
            type="file"
            multiple
            className="hidden"
            onChange={handleFileChange}
            accept=".pdf,.txt,.md,.doc,.docx,.json,.csv"
          />
          {uploading ? "Uploading..." : "Click to select files"}
        </label>

        {error && (
          <div className="mt-2 text-[11px] text-rose-300">{error}</div>
        )}
      </div>
      {/* for fetching the urls */}
      {/* Add URLs card */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
        <h3 className="text-sm font-semibold text-slate-100 mb-1">
          Add web pages
        </h3>
        <p className="text-xs text-slate-400 mb-2">
          Paste one or more URLs (separated by new lines or commas). The
          content will be fetched, converted to text, and treated like
          uploaded documents.
        </p>
        <form onSubmit={handleAddUrls} className="space-y-2">
          <textarea
            className="w-full rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-xs outline-none focus:border-sky-500 min-h-[60px]"
            placeholder={"https://example.com/article\nhttps://another.site/post"}
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={addingUrls || !urlInput.trim()}
            className="text-xs px-3 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400"
          >
            {addingUrls ? "Fetching..." : "Add URLs as documents"}
          </button>
        </form>
      </div>


      {/* Documents list */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
        <h3 className="text-sm font-semibold text-slate-100 mb-2">
          Uploaded files
        </h3>
        {documents.length === 0 && !loadingDocs && (
          <p className="text-xs text-slate-500">
            No documents uploaded yet. Add some above.
          </p>
        )}
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="text-xs flex flex-col border border-slate-700 rounded-lg px-3 py-2 bg-slate-950/60"
            >
              <span className="text-slate-100">{doc.filename}</span>
              <span className="text-[10px] text-slate-500">
                type: {doc.content_type || "unknown"}
              </span>
              <span className="text-[10px] text-slate-500">
                uploaded:{" "}
                {new Date(doc.created_at).toLocaleString(undefined, {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Pipeline controls */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-[11px] text-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            Pipeline
          </h3>
          <span className="text-[10px] text-slate-500">
            1) Process → 2) Embed → 3) Chat
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleProcess}
            disabled={processing || uploading || documents.length === 0}
            className="px-3 py-2 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processing ? "Processing..." : "1. Process documents"}
          </button>

          <button
            type="button"
            onClick={handleEmbed}
            disabled={embedding}
            className="px-3 py-2 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {embedding ? "Embedding..." : "2. Generate embeddings"}
          </button>
        </div>

        <div className="space-y-1 text-[11px] text-slate-400">
          {lastProcessMessage && (
            <div className="text-emerald-300">{lastProcessMessage}</div>
          )}
          {lastEmbedMessage && (
            <div className="text-sky-300">{lastEmbedMessage}</div>
          )}
          {!lastProcessMessage && !lastEmbedMessage && (
            <p>
              After uploading documents, click{" "}
              <span className="text-slate-100">Process documents</span> to
              extract text and create chunks, then{" "}
              <span className="text-slate-100">Generate embeddings</span> to
              prepare the session for RAG chat.
            </p>
          )}
          {error && (
            <div className="text-rose-300">
              {error}
            </div>
          )}
        </div>
      </div>
      {/* #### */}
      {/* Chat UI */}
      <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            Chat with this session
          </h3>
          <span className="text-[10px] text-slate-500">
            Uses processed chunks + embeddings
          </span>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-2 pr-1 border border-slate-800 rounded-lg p-2 bg-slate-950/60">
          {chatMessages.length === 0 && (
            <div className="text-[11px] text-slate-500">
              No messages yet. Ask a question about your uploaded documents,
              for example:{" "}
              <span className="text-slate-200">
                &quot;What are the main recommendations in this PDF?&quot;
              </span>
            </div>
          )}

          {chatMessages.map((m) => (
            <div
              key={m.id}
              className={
                "text-xs rounded-md px-3 py-2 max-w-full " +
                (m.role === "user"
                  ? "bg-sky-900/40 text-sky-100 self-end ml-auto"
                  : "bg-slate-800/60 text-slate-100")
              }
            >
              <div className="font-semibold mb-0.5">
                {m.role === "user" ? "You" : "AgentDesk"}
              </div>
              <div className="whitespace-pre-wrap text-[11px]">
                {m.text}
              </div>
              {m.role === "assistant" && m.sourcesSummary && (
                <div className="mt-1 text-[10px] text-slate-400">
                  Sources: {m.sourcesSummary}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleChatSubmit} className="flex gap-2">
          <input
            className="flex-1 rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-sm outline-none focus:border-sky-500"
            placeholder="Ask something about your documents..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={chatLoading || !chatInput.trim()}
            className="px-3 py-2 rounded-md bg-sky-600 hover:bg-sky-500 text-xs disabled:bg-slate-700 disabled:text-slate-400"
          >
            {chatLoading ? "Asking..." : "Send"}
          </button>
        </form>
      </div>


    </div>
  );
}
