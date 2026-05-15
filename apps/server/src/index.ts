import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "crypto";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL ?? "http://localhost:3000", methods: ["GET", "POST"] },
});

app.use(cors());
app.use(express.json());

interface SessionInfo {
  id: string;
  hostSocketId: string;
  participants: Map<string, { socketId: string; displayName: string }>;
  createdAt: Date;
}

const sessions = new Map<string, SessionInfo>();

app.get("/health", (_req, res) => {
  res.json({ status: "ok", sessions: sessions.size });
});

app.post("/sessions", (_req, res) => {
  const id = randomUUID().slice(0, 8).toUpperCase();
  res.json({ sessionId: id });
});

app.get("/sessions/:id", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) return res.status(404).json({ error: "Session not found" });
  res.json({
    id: session.id,
    participantCount: session.participants.size,
    isFull: session.participants.size >= 2,
  });
});

io.on("connection", (socket) => {
  let currentSessionId: string | null = null;

  socket.on("join-session", ({ sessionId, displayName }: { sessionId: string; displayName: string }) => {
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, {
        id: sessionId,
        hostSocketId: socket.id,
        participants: new Map(),
        createdAt: new Date(),
      });
    }

    const session = sessions.get(sessionId)!;

    if (session.participants.size >= 2) {
      socket.emit("error", { message: "Session is full (max 2 musicians)" });
      return;
    }

    session.participants.set(socket.id, { socketId: socket.id, displayName });
    currentSessionId = sessionId;
    socket.join(sessionId);

    const others = [...session.participants.entries()]
      .filter(([id]) => id !== socket.id)
      .map(([, p]) => p);

    socket.emit("session-joined", {
      sessionId,
      participants: others,
      isInitiator: session.participants.size === 1,
    });

    socket.to(sessionId).emit("participant-joined", { socketId: socket.id, displayName });

    console.log(`[${sessionId}] ${displayName} joined (${session.participants.size}/2)`);
  });

  socket.on("offer", ({ to, offer }: { to: string; offer: RTCSessionDescriptionInit }) => {
    io.to(to).emit("offer", { from: socket.id, offer });
  });

  socket.on("answer", ({ to, answer }: { to: string; answer: RTCSessionDescriptionInit }) => {
    io.to(to).emit("answer", { from: socket.id, answer });
  });

  socket.on("ice-candidate", ({ to, candidate }: { to: string; candidate: RTCIceCandidateInit }) => {
    io.to(to).emit("ice-candidate", { from: socket.id, candidate });
  });

  socket.on("ping-request", () => {
    socket.emit("ping-response");
  });

  socket.on("disconnect", () => {
    if (!currentSessionId) return;
    const session = sessions.get(currentSessionId);
    if (!session) return;

    const participant = session.participants.get(socket.id);
    session.participants.delete(socket.id);

    if (session.participants.size === 0) {
      sessions.delete(currentSessionId);
    } else {
      socket.to(currentSessionId).emit("participant-left", {
        socketId: socket.id,
        displayName: participant?.displayName,
      });
    }

    console.log(`[${currentSessionId}] ${participant?.displayName ?? socket.id} left`);
  });
});

const PORT = process.env.PORT ?? 4000;
httpServer.listen(PORT, () => {
  console.log(`Collab Live server → http://localhost:${PORT}`);
});
