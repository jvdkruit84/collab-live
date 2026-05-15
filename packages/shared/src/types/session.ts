export interface Session {
  id: string;
  name: string;
  hostId: string;
  participants: Participant[];
  maxParticipants: number;
  isPublic: boolean;
  bpm: number;
  key: string;
  createdAt: Date;
}

export interface Participant {
  id: string;
  userId: string;
  displayName: string;
  instrument: string;
  isMuted: boolean;
  latencyMs: number;
  joinedAt: Date;
}

export type SessionEvent =
  | { type: "participant_joined"; participant: Participant }
  | { type: "participant_left"; participantId: string }
  | { type: "session_updated"; session: Partial<Session> }
  | { type: "recording_started" }
  | { type: "recording_stopped"; downloadUrl: string };
