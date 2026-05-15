"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { Socket } from "socket.io-client";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export type ConnectionState = "idle" | "connecting" | "connected" | "failed" | "disconnected";

interface UseWebRTCProps {
  socket: Socket | null;
  sessionId: string;
  displayName: string;
  isInitiator: boolean;
  remotePeerId: string | null;
}

export function useWebRTC({ socket, sessionId, displayName, isInitiator, remotePeerId }: UseWebRTCProps) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pingStartRef = useRef<number>(0);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    pc.onicecandidate = ({ candidate }) => {
      if (candidate && socket && remotePeerId) {
        socket.emit("ice-candidate", { to: remotePeerId, candidate });
      }
    };

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === "connected") setConnectionState("connected");
      else if (state === "failed" || state === "closed") setConnectionState("failed");
      else if (state === "connecting") setConnectionState("connecting");
      else if (state === "disconnected") setConnectionState("disconnected");
    };

    return pc;
  }, [socket, remotePeerId]);

  // Start call when we know the remote peer
  const startCall = useCallback(async () => {
    if (!socket || !remotePeerId || !localStreamRef.current) return;

    const pc = createPeerConnection();
    localStreamRef.current.getTracks().forEach((track) => {
      pc.addTrack(track, localStreamRef.current!);
    });

    setConnectionState("connecting");
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("offer", { to: remotePeerId, offer });
  }, [socket, remotePeerId, createPeerConnection]);

  // Get microphone access
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 48000 }, video: false })
      .then((stream) => { localStreamRef.current = stream; })
      .catch((err) => { console.error("Mic access denied:", err); });

    return () => { localStreamRef.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  // WebRTC signaling handlers
  useEffect(() => {
    if (!socket) return;

    socket.on("offer", async ({ from, offer }: { from: string; offer: RTCSessionDescriptionInit }) => {
      if (!localStreamRef.current) return;
      const pc = createPeerConnection();
      localStreamRef.current.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current!));

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      setConnectionState("connecting");
      socket.emit("answer", { to: from, answer });
    });

    socket.on("answer", async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
      await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
    });

    socket.on("ice-candidate", async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      try { await pcRef.current?.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
    });

    socket.on("ping-response", () => {
      setLatencyMs(Math.round((Date.now() - pingStartRef.current) / 2));
    });

    return () => {
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("ping-response");
    };
  }, [socket, sessionId, displayName, createPeerConnection]);

  // Initiate call once we have a remote peer and we're the initiator
  useEffect(() => {
    if (isInitiator && remotePeerId && localStreamRef.current) {
      // Small delay to ensure the other side is ready
      const t = setTimeout(startCall, 500);
      return () => clearTimeout(t);
    }
  }, [isInitiator, remotePeerId, startCall]);

  // Latency ping
  useEffect(() => {
    if (connectionState !== "connected" || !socket) return;

    pingIntervalRef.current = setInterval(() => {
      pingStartRef.current = Date.now();
      socket.emit("ping-request");
    }, 3000);

    return () => {
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
    };
  }, [connectionState, socket]);

  const toggleMute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsMuted((m) => !m);
  }, []);

  const hangUp = useCallback(() => {
    pcRef.current?.close();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    setConnectionState("disconnected");
  }, []);

  return {
    localStream: localStreamRef.current,
    remoteStream,
    connectionState,
    isMuted,
    latencyMs,
    toggleMute,
    hangUp,
  };
}
