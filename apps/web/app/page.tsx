"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function createSession() {
    if (!name.trim()) { setError("Enter your name first"); return; }
    setCreating(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/sessions`, { method: "POST" });
      const { sessionId } = await res.json();
      router.push(`/session/${sessionId}?name=${encodeURIComponent(name.trim())}`);
    } catch {
      setError("Could not reach server. Is it running?");
      setCreating(false);
    }
  }

  function joinSession() {
    if (!name.trim()) { setError("Enter your name first"); return; }
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 8) { setError("Session code must be 8 characters"); return; }
    router.push(`/session/${code}?name=${encodeURIComponent(name.trim())}`);
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      {/* Background glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-brand-500 opacity-5 rounded-full blur-3xl" />
      </div>

      {/* Logo */}
      <div className="mb-12 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center text-black text-xl font-bold">
            ♪
          </div>
          <span className="text-2xl font-bold tracking-tight">Collab Live</span>
        </div>
        <h1 className="text-5xl font-bold tracking-tight mb-4">
          Play music together,<br />
          <span className="text-gradient">anywhere in the world</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-md mx-auto">
          Real-time music collaboration with ultra-low latency.
          No installs. Just play.
        </p>
      </div>

      {/* Card */}
      <div className="card p-8 w-full max-w-md">
        {/* Name input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-400 mb-2">Your name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(""); }}
            placeholder="e.g. John"
            maxLength={30}
            className="w-full bg-surface-700 border border-surface-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>

        {/* Create */}
        <button
          onClick={createSession}
          disabled={creating}
          className="btn-primary w-full mb-4 text-base disabled:opacity-50"
        >
          {creating ? "Creating session…" : "Start a new session"}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-surface-600" />
          <span className="text-gray-600 text-sm">or join existing</span>
          <div className="flex-1 h-px bg-surface-600" />
        </div>

        {/* Join */}
        <div className="flex gap-2">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setError(""); }}
            placeholder="Session code"
            maxLength={8}
            className="flex-1 bg-surface-700 border border-surface-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 transition-colors font-mono tracking-widest text-center uppercase"
          />
          <button onClick={joinSession} className="btn-secondary px-5">
            Join
          </button>
        </div>

        {error && (
          <p className="mt-4 text-red-400 text-sm text-center">{error}</p>
        )}
      </div>

      {/* Footer */}
      <p className="mt-8 text-gray-700 text-sm">
        Open source · WebRTC · No account needed
      </p>
    </main>
  );
}
