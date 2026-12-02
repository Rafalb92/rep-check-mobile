import type { SquatAnalysis } from "@/analysis/squat-analysis";
import type { PoseRecording } from "@/vision/pose-recorder";

import { formatDegrees, formatSeconds, formatSignedDegrees } from "./format";

/** Plain-text report of a recording and its analysis, for logs and sharing. */
export function formatAnalysisReport(
  recording: PoseRecording,
  analysis: SquatAnalysis,
): string {
  const durationSec = recording.durationMs / 1000;
  const fps = durationSec > 0 ? recording.frames.length / durationSec : 0;

  const lines = [
    "=== RepCheck squat report ===",
    `capture: ${recording.frames.length} frames, ${durationSec.toFixed(1)} s, ~${fps.toFixed(0)} fps, ${recording.cameraPosition} camera`,
    `side: ${analysis.side ?? "none"}, valid knee angle in ${(analysis.validFrameRatio * 100).toFixed(0)}% of frames`,
    [
      `reps: ${analysis.reps.length}`,
      `avg depth ${formatDegrees(analysis.avgDepth)}`,
      `spread ${formatDegrees(analysis.depthSpread)}`,
      `descent ${formatSeconds(analysis.avgDescentMs)}`,
      `ascent ${formatSeconds(analysis.avgAscentMs)}`,
      `trunk-shin ${formatSignedDegrees(analysis.avgTrunkShinDiff)}`,
    ].join(" | "),
    ...analysis.reps.map((r) =>
      [
        `rep ${r.index}: depth ${formatDegrees(r.minAngle)}`,
        `down ${formatSeconds(r.descentMs)} up ${formatSeconds(r.ascentMs)}`,
        `trunk ${formatDegrees(r.trunkLean)} shin ${formatDegrees(r.shinAngle)} diff ${formatSignedDegrees(r.trunkShinDiff)}`,
      ].join(" | "),
    ),
  ];

  return lines.join("\n");
}
