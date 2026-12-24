// The rules of the optional webcam check. No server or browser code here: scripts/check-webcam.mjs tests this file.

/**
 * Whether learners may turn on the webcam check in a test. It is not tried in a real browser yet, and the privacy text needs
 * the owner's approval (docs/product/requirements.md, FR-22). While it is false, nothing about it is shown, loaded or said.
 * The integrity check page, both tests and the privacy page change with it.
 */
export const WEBCAM_CHECK_OPEN: boolean = false;

/** Time between two checks */
export const CHECK_EVERY_MS = 2000;
/** So many checks in a row must see the same problem before the learner gets a message: about 8 seconds */
export const TELL_AFTER = 4;
/** So many checks in a row must see one face before the message goes away, so that it does not flicker */
export const CLEAR_AFTER = 2;

export type FaceProblem = "none" | "many";
export interface FaceWatch {
  /** What the last check saw */
  seen: "one" | FaceProblem;
  /** How many checks in a row saw that */
  inRow: number;
  /** The message to show now, or null */
  tell: FaceProblem | null;
}
export const WATCH_START: FaceWatch = { seen: "one", inRow: 0, tell: null };

/** The next state after a check that saw `faces` faces. It lives in the page's memory only: never save, send or log it. */
export function nextWatch(w: FaceWatch, faces: number): FaceWatch {
  const seen = faces === 1 ? "one" : faces > 1 ? "many" : "none";
  const inRow = seen === w.seen ? w.inRow + 1 : 1;
  if (seen === "one") return { seen, inRow, tell: inRow >= CLEAR_AFTER ? null : w.tell };
  return { seen, inRow, tell: inRow >= TELL_AFTER ? seen : w.tell };
}
