// Counts faces in a video, in this browser. Loaded only for the webcam check in tests, if turned on, and for the hint in the video interview.
// Keep @mediapipe/tasks-vision at 0.10.35 or check again: at least 1.5.0 sends usage numbers to Google.
import { FaceDetector } from "@mediapipe/tasks-vision";

export interface FaceCounter { count: (video: HTMLVideoElement) => number; close: () => void }

/**
 * The detector writes "INFO: ..." lines with console.error, and next dev shows those as errors. It keeps the console.error it
 * finds while loading, so it gets one that leaves out only those lines. Real errors still show.
 */
async function withoutInfoLines<T>(load: () => Promise<T>): Promise<T> {
  const real = console.error;
  const quiet = (...args: unknown[]) => { if (!(typeof args[0] === "string" && args[0].startsWith("INFO: "))) real.apply(console, args); };
  console.error = quiet;
  try { return await load(); } finally { if (console.error === quiet) console.error = real; }
}

export async function openFaceCounter(): Promise<FaceCounter> {
  // All files come from our own server. The build copies the first two out of the package.
  const detector = await withoutInfoLines(() => FaceDetector.createFromOptions({
    wasmLoaderPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.js", import.meta.url).toString(),
    wasmBinaryPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.wasm", import.meta.url).toString(),
  }, { baseOptions: { modelAssetPath: "/models/blaze_face_short_range.tflite", delegate: "CPU" }, runningMode: "IMAGE" }));
  return { count: (video) => detector.detect(video).detections.length, close: () => detector.close() };
}
