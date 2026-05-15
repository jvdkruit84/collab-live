"use client";

import { AudioVisualizer } from "./AudioVisualizer";

interface ParticipantCardProps {
  displayName: string;
  stream: MediaStream | null;
  isLocal?: boolean;
  isMuted?: boolean;
  latencyMs?: number | null;
}

export function ParticipantCard({
  displayName,
  stream,
  isLocal = false,
  isMuted = false,
  latencyMs = null,
}: ParticipantCardProps) {
  const initials = displayName.slice(0, 2).toUpperCase();
  const color = isLocal ? "#22c55e" : "#818cf8";

  return (
    <div className="card p-6 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background: color + "25", color }}
          >
            {initials}
          </div>
          <div>
            <p className="font-semibold text-white">
              {displayName} {isLocal && <span className="text-gray-500 font-normal text-sm">(you)</span>}
            </p>
            {latencyMs !== null && (
              <p className="text-xs" style={{ color: latencyMs < 50 ? "#22c55e" : latencyMs < 100 ? "#facc15" : "#f87171" }}>
                {latencyMs}ms latency
              </p>
            )}
          </div>
        </div>

        {/* Status indicators */}
        <div className="flex items-center gap-2">
          {isMuted ? (
            <span className="text-xs bg-red-500/15 text-red-400 px-2 py-1 rounded-full">muted</span>
          ) : (
            <span className="flex items-center gap-1 text-xs" style={{ color }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: color }} />
              live
            </span>
          )}
        </div>
      </div>

      {/* Visualizer */}
      <div className="bg-surface-800 rounded-xl p-3">
        {stream && !isMuted ? (
          <AudioVisualizer stream={stream} color={color} height={56} />
        ) : (
          <div className="h-14 flex items-center justify-center text-gray-700 text-sm">
            {isMuted ? "🔇 Muted" : "Waiting for audio…"}
          </div>
        )}
      </div>
    </div>
  );
}
