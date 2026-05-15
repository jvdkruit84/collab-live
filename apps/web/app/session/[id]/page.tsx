"use client";

import { useEffect, useRef, useState, use } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { ParticipantCard } from "@/components/ParticipantCard";
import { useWebRTC } from "@/lib/hooks/useWebRTC";

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:4000";

interface Participant {
  socketId: string;
  displayName: string;
}

export default function SessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ name?: string }>;
}) {
  const { id: sessionId } = use(params);
  const { name } = use(searchParams);
  const displayName = name ?? "Anonymous";
  const router = useRouter();

  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [remotePeer, setRemotePeer] = useState<Participant | null>(null);
  const [isInitiator, setIsInitiator] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Connecting to server…");

  const { remoteStream, connectionState, isMuted, latencyMs, toggleMute, hangUp } = useWebRTC({
    socket,
    sessionId,
    displayName,
    isInitiator,
    remotePeerId: remotePeer?.socketId ?? null,
  });

  // Attach remote stream to audio element
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Socket setup
  useEffect(() => {
    const s = io(SERVER_URL, { transports: ["websocket"] });
    socketRef.current = s;
    setSocket(s);

    s.on("connect", () => {
      setIsConnected(true);
      setStatusMsg("Joining session…");
      s.emit("join-session", { sessionId, displayName });
    });

    s.on("session-joined", ({ participants, isInitiator: init }: { participants: Participant[]; isInitiator: boolean }) => {
      setIsInitiator(init);
      if (participants.length > 0) {
        setRemotePeer(participants[0]);
        setStatusMsg("Establishing audio connection…");
      } else {
        setStatusMsg("Waiting for another musician to join…");
      }
    });

    s.on("participant-joined", (p: Participant) => {
      setRemotePeer(p);
      setStatusMsg("Establishing audio connection…");
    });

    s.on("participant-left", () => {
      setRemotePeer(null);
      setStatusMsg("Other musician left. Waiting…");
    });

    s.on("error", ({ message }: { message: string }) => {
      setStatusMsg(`Error: ${message}`);
    });

    s.on("disconnect", () => setIsConnected(false));

    return () => { s.disconnect(); };
  }, [sessionId, displayName]);

  useEffect(() => {
    if (connectionState === "connected") setStatusMsg("Live — audio connected!");
    if (connectionState === "connecting") setStatusMsg("Establishing audio connection…");
    if (connectionState === "failed") setStatusMsg("Connection failed. Try refreshing.");
  }, [connectionState]);

  function copyCode() {
    navigator.clipboard.writeText(sessionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function leave() {
    hangUp();
    socketRef.current?.disconnect();
    router.push("/");
  }

  const isLive = connectionState === "connected";

  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-surface-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-black font-bold text-sm">♪</div>
          <span className="font-semibold">Collab Live</span>
        </div>

        <div className="flex items-center gap-4">
          {/* Session code */}
          <button
            onClick={copyCode}
            className="flex items-center gap-2 bg-surface-700 hover:bg-surface-600 transition-colors px-4 py-2 rounded-xl"
          >
            <span className="text-gray-400 text-sm">Session:</span>
            <span className="font-mono font-bold tracking-widest text-white">{sessionId}</span>
            <span className="text-gray-500 text-xs">{copied ? "✓ Copied" : "Copy"}</span>
          </button>

          {/* Connection dot */}
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${isLive ? "bg-brand-500 animate-pulse" : isConnected ? "bg-yellow-500" : "bg-red-500"}`} />
            <span className="text-gray-400 hidden sm:block">
              {isLive ? "Live" : isConnected ? "Connected" : "Offline"}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-6 max-w-2xl mx-auto w-full">

        {/* Status message */}
        <p className={`text-sm ${isLive ? "text-brand-400" : "text-gray-500"}`}>
          {statusMsg}
        </p>

        {/* Participants */}
        <div className="w-full grid gap-4 sm:grid-cols-2">
          {/* Local */}
          <ParticipantCard
            displayName={displayName}
            stream={null}
            isLocal
            isMuted={isMuted}
          />

          {/* Remote */}
          {remotePeer ? (
            <ParticipantCard
              displayName={remotePeer.displayName}
              stream={remoteStream}
              latencyMs={latencyMs}
            />
          ) : (
            <div className="card p-6 flex flex-col items-center justify-center gap-3 opacity-50">
              <div className="w-10 h-10 rounded-full bg-surface-600 flex items-center justify-center text-gray-600 text-xl">+</div>
              <p className="text-gray-600 text-sm">Waiting for musician…</p>
              <p className="text-gray-700 text-xs">Share the session code above</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4 mt-4">
          <button
            onClick={toggleMute}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
              isMuted
                ? "bg-red-500/15 text-red-400 border border-red-500/40 hover:bg-red-500/25"
                : "bg-surface-700 text-white border border-surface-600 hover:border-gray-500"
            }`}
          >
            {isMuted ? "🔇 Unmute" : "🎙️ Mute"}
          </button>

          <button onClick={leave} className="btn-danger">
            Leave session
          </button>
        </div>
      </div>

      {/* Hidden audio element for remote stream */}
      <audio ref={remoteAudioRef} autoPlay playsInline />
    </main>
  );
}
