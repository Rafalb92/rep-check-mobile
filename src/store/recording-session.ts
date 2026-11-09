import type { SquatAnalysis } from "@/analysis/squat-analysis";
import type { PoseRecording } from "@/vision/pose-recorder";

export interface RecordingSession {
  recording: PoseRecording;
  analysis: SquatAnalysis;
}

/**
 * In-memory hand-off between the capture screen and the result screen.
 * Read once on mount, so no reactivity is needed. Lost on JS reload;
 * replaced by SQLite persistence later.
 */
let current: RecordingSession | null = null;

export function setCurrentSession(session: RecordingSession): void {
  current = session;
}

export function getCurrentSession(): RecordingSession | null {
  return current;
}
