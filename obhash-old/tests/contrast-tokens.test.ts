import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(raw: string): RGBA {
  const val = raw.trim();
  if (val.startsWith("#")) {
    const hex = val.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return { r, g, b, a: 1 };
  }
  const match = val.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(",").map((p) => parseFloat(p.trim()));
    return {
      r: parts[0],
      g: parts[1],
      b: parts[2],
      a: parts.length >= 4 ? parts[3] : 1,
    };
  }
  throw new Error(`Unsupported color token: ${raw}`);
}

function compositeOver(fg: RGBA, bg: RGBA): RGBA {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relativeLuminance(c: RGBA): number {
  const channel = (v: number) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

function contrastRatio(fgRaw: string, bgRaw: string, baseRaw?: string): number {
  const base = baseRaw ? parseColor(baseRaw) : parseColor(bgRaw);
  const bg = baseRaw ? compositeOver(parseColor(bgRaw), base) : parseColor(bgRaw);
  const fg = compositeOver(parseColor(fgRaw), bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractTokens(block: string): Record<string, string> {
  const map: Record<string, string> = {};
  const regex = /(--ai-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(block)) !== null) {
    map[m[1]] = m[2].trim();
  }
  return map;
}

describe("WCAG AA Design Token Contrast", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/app/globals.css"),
    "utf8"
  );

  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\n\}/);
  const lightMatch = css.match(/@media\s*\(prefers-color-scheme:\s*light\)\s*\{\s*:root\s*\{([\s\S]*?)\n\s*\}/);

  assert.ok(rootMatch, "Could not locate :root token block in globals.css");
  assert.ok(lightMatch, "Could not locate light-mode token block in globals.css");

  const dark = extractTokens(rootMatch[1]);
  const light = { ...dark, ...extractTokens(lightMatch[1]) };

  for (const [themeName, t] of [
    ["Dark", dark],
    ["Light", light],
  ] as const) {
    it(`${themeName} mode text/background pairs pass >= 4.5:1 and UI borders/focus pass >= 3.0:1`, () => {
      const textPairs: Array<[string, string, string, string?]> = [
        ["text on bg", t["--ai-text"], t["--ai-bg"]],
        ["muted on bg", t["--ai-muted"], t["--ai-bg"]],
        ["text on panel", t["--ai-text"], t["--ai-panel"], t["--ai-bg"]],
        ["muted on panel", t["--ai-muted"], t["--ai-panel"], t["--ai-bg"]],
        ["independent on bg", t["--ai-independent"], t["--ai-bg"]],
        ["independent on independent-soft", t["--ai-independent"], t["--ai-independent-soft"], t["--ai-bg"]],
        ["ai-assisted on bg", t["--ai-assisted"], t["--ai-bg"]],
        ["ai-assisted on assisted-soft", t["--ai-assisted"], t["--ai-assisted-soft"], t["--ai-bg"]],
        ["accent-text on bg", t["--ai-accent-text"], t["--ai-bg"]],
        ["accent-text on accent-soft", t["--ai-accent-text"], t["--ai-accent-soft"], t["--ai-bg"]],
        ["primary button text on primary button bg", t["--ai-button-primary-text"], t["--ai-button-primary-bg"]],
      ];

      for (const [label, fg, bg, base] of textPairs) {
        const ratio = contrastRatio(fg, bg, base);
        assert.ok(
          ratio >= 4.5,
          `${themeName} ${label} contrast ${ratio.toFixed(2)}:1 is below 4.5:1`
        );
      }

      const uiPairs: Array<[string, string, string]> = [
        ["panel border on bg", t["--ai-panel-border"], t["--ai-bg"]],
        ["focus ring (independent) on bg", t["--ai-independent"], t["--ai-bg"]],
      ];

      for (const [label, fg, bg] of uiPairs) {
        const ratio = contrastRatio(fg, bg);
        assert.ok(
          ratio >= 3.0,
          `${themeName} ${label} contrast ${ratio.toFixed(2)}:1 is below 3.0:1`
        );
      }
    });
  }
});
