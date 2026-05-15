export interface AudioTrack {
  participantId: string;
  stem: AudioStem;
  gainDb: number;
  panPosition: number; // -1 (left) to 1 (right)
}

export type AudioStem = "full" | "vocals" | "drums" | "bass" | "other";

export interface AudioConfig {
  sampleRate: 44100 | 48000;
  bitDepth: 16 | 24;
  channels: 1 | 2;
  bufferSize: 128 | 256 | 512;
}

export interface LatencyReport {
  participantId: string;
  networkLatencyMs: number;
  processingLatencyMs: number;
  compensationOffsetMs: number;
}
