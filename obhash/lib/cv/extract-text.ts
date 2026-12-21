"use client";

/**
 * Reads the text out of a CV file in the browser. The file itself never leaves the device;
 * only the text is sent on, and only after the learner agrees.
 * PDF via pdf.js, Word (.docx) via mammoth, plain text as is. Libraries load only when needed.
 */
export const CV_ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
/** 4.5 MB: the most a Vercel Function accepts in one request, so the file can also be kept in Blob storage. */
export const MAX_CV_BYTES = 4_500_000;

/** status: the HTTP status when the error came from the server, e.g. 422 when the CV had nothing to match */
export class CvReadError extends Error {
  constructor(message: string, readonly status?: number) { super(message); }
}

// Email addresses, phone numbers and links, but not year ranges like "2018 - 2024" that look like phone numbers.
const YEARS = /^\d{4}\s*-\s*\d{4}$/;
const CONTACT = /[\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d\s()-]{7,}\d|https?:\/\/\S+|\bwww\.\S+|\b[\w-]+\.(?:com|net|org|bd)(?:\/\S*)?/gi;

/** Removes contact details before the text leaves the browser: reading skills never needs them. */
export function stripContacts(text: string): string {
  return text.replace(CONTACT, (m) => (YEARS.test(m.trim()) ? m : ""));
}

const READ_TIMEOUT_MS = 15_000;

/**
 * Safety: the type is decided by the file's first bytes, not its name, so a renamed file can't
 * pick a reader. Reading has a time limit, so a file built to hang the parser can't freeze the tab.
 * Only the cleaned text leaves this function.
 */
export async function extractCvText(file: File): Promise<string> {
  if (file.size > MAX_CV_BYTES) throw new CvReadError("That file is over 4.5 MB. Try a smaller file, or paste the text instead.");
  if (file.size === 0) throw new CvReadError("That file is empty.");

  const kind = await sniff(file);
  const reader = kind === "pdf" ? readPdf(file) : kind === "docx" ? readDocx(file) : kind === "text" ? file.text() : null;
  if (!reader) throw new CvReadError("Use a PDF, Word (.docx) or text file, or paste the text instead.");

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new CvReadError("That file took too long to read. Try another file, or paste the text instead.")), READ_TIMEOUT_MS);
  });
  let text: string;
  try {
    text = await Promise.race([reader, timeout]);
  } catch (e) {
    if (e instanceof CvReadError) throw e;
    throw new CvReadError("We couldn't open that file. It may be damaged or protected. Try another file, or paste the text instead.");
  } finally {
    clearTimeout(timer);
  }

  text = text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "") // control and hidden direction characters
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()
    .slice(0, 20_000);
  if (text.length < 40) {
    throw new CvReadError("We couldn't find text in that file. If it's a scanned photo, paste the text instead.");
  }
  return text;
}

/** What the file really is, from its first bytes. */
async function sniff(file: File): Promise<"pdf" | "docx" | "text" | null> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const starts = (...b: number[]) => b.every((x, i) => head[i] === x);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "pdf"; // %PDF-
  if (starts(0x50, 0x4b, 0x03, 0x04)) return file.name.toLowerCase().endsWith(".docx") ? "docx" : null; // zip: only as .docx
  // Plain text: no NUL bytes in the first KB (binary files almost always have some).
  if (file.name.toLowerCase().endsWith(".txt") && !head.includes(0)) return "text";
  return null;
}

async function readPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  // Hardened: no embedded font programs, no XFA forms, no extra fetches; text extraction needs none of them.
  // (pdf.js 6 no longer uses eval at all, which closed the 2024 font-code hole.)
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    disableAutoFetch: true,
    disableStream: true,
  });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : "")).join(""));
  }
  await task.destroy();
  return pages.join("\n\n");
}

async function readDocx(file: File) {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value;
}
