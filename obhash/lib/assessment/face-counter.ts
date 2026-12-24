// Counts faces in a video, in this browser. Loaded only after the learner turned the webcam check on.
// Keep @mediapipe/tasks-vision at 0.10.35 or check again: at least 1.5.0 sends usage numbers to Google.
import { FaceDetector } from "@mediapipe/tasks-vision";

export interface FaceCounter { count: (video: HTMLVideoElement) => number; close: () => void }

export async function openFaceCounter(): Promise<FaceCounter> {
  // All files come from our own server. The build copies the first two out of the package.
  const detector = await FaceDetector.createFromOptions({
    wasmLoaderPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.js", import.meta.url).toString(),
    wasmBinaryPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.wasm", import.meta.url).toString(),
  }, { baseOptions: { modelAssetPath: "/models/blaze_face_short_range.tflite", delegate: "CPU" }, runningMode: "IMAGE" });
  return { count: (video) => detector.detect(video).detections.length, close: () => detector.close() };
}
