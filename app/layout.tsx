// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { SessionSidebar } from "../components/SessionSidebar";

export const metadata: Metadata = {
  title: "AgentDesk",
  description: "AgentDesk – AI research assistant",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50">
        <div className="flex min-h-screen">
          <SessionSidebar />
          <main className="flex-1 bg-slate-950">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

