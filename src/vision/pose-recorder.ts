export type CameraPosition = "back" | "front";

/** Structural landmark shape as returned by the pose detector (normalized 0..1). */
interface RawLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface Keypoint {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface PoseFrame {
  /** Milliseconds since recording start (monotonic clock, JS arrival time). */
  t: number;
  /** 33 BlazePose keypoints, normalized to the model input image. */
  keypoints: Keypoint[];
}

export interface PoseRecording {
  cameraPosition: CameraPosition;
  /** Model input image size in px; landmark x/y are normalized against these. */
  imageWidth: number;
  imageHeight: number;
  /** Wall-clock start time (epoch ms), for display and persistence only. */
  startedAt: number;
  durationMs: number;
  frames: PoseFrame[];
}

/**
 * Collects pose frames between start() and stop().
 * Plain class (no React) so it can be unit-tested and reused outside the screen.
 */
export class PoseRecorder {
  private frames: PoseFrame[] = [];
  private active = false;
  private startedAtPerf = 0;
  private startedAtEpoch = 0;
  private cameraPosition: CameraPosition = "back";
  private imageWidth = 0;
  private imageHeight = 0;

  get isRecording(): boolean {
    return this.active;
  }

  get frameCount(): number {
    return this.frames.length;
  }

  start(cameraPosition: CameraPosition): void {
    this.frames = [];
    this.cameraPosition = cameraPosition;
    this.imageWidth = 0;
    this.imageHeight = 0;
    this.startedAtPerf = performance.now();
    this.startedAtEpoch = Date.now();
    this.active = true;
  }

  push(
    landmarks: readonly RawLandmark[],
    imageWidth: number,
    imageHeight: number,
  ): void {
    if (!this.active) return;

    if (this.frames.length === 0) {
      this.imageWidth = imageWidth;
      this.imageHeight = imageHeight;
    }

    // Copy into plain objects: never keep references to bridge-owned data
    this.frames.push({
      t: performance.now() - this.startedAtPerf,
      keypoints: landmarks.map((l) => ({
        x: l.x,
        y: l.y,
        z: l.z,
        visibility: l.visibility ?? 0,
      })),
    });
  }

  stop(): PoseRecording {
    this.active = false;
    return {
      cameraPosition: this.cameraPosition,
      imageWidth: this.imageWidth,
      imageHeight: this.imageHeight,
      startedAt: this.startedAtEpoch,
      durationMs: performance.now() - this.startedAtPerf,
      frames: this.frames,
    };
  }
}

/** BlazePose indices for the lower body, used for a quick capture-quality check. */
const LOWER_BODY = [23, 24, 25, 26, 27, 28] as const; // hips, knees, ankles

export function summarizeRecording(rec: PoseRecording): string {
  const seconds = rec.durationMs / 1000;
  const fps = rec.frames.length / seconds;

  let visSum = 0;
  let visCount = 0;
  for (const frame of rec.frames) {
    for (const i of LOWER_BODY) {
      visSum += frame.keypoints[i]?.visibility ?? 0;
      visCount += 1;
    }
  }
  const lowerBodyVisibility = visCount > 0 ? visSum / visCount : 0;

  return [
    `${rec.frames.length} frames in ${seconds.toFixed(1)} s (~${fps.toFixed(1)} fps)`,
    `image ${rec.imageWidth}x${rec.imageHeight}, ${rec.cameraPosition} camera`,
    `lower-body visibility avg ${lowerBodyVisibility.toFixed(2)}`,
  ].join(" | ");
}
