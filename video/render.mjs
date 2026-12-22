// CHROME_FLAGS="" turns the GPU off (about 3x slower).
// Renders index.html to MP4 with headless Chrome and ffmpeg. No npm packages. Needs Node 22+.
//   node render.mjs                    full film -> out/obhash-30s.mp4
//   node render.mjs --range 8.3,11     re-render only those seconds, reuse the other frames in out/frames
//   node render.mjs --stills 1,3.5     single frames -> out/still-*.jpg
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url)), out = join(dir, "out"), FPS = 30;
const CHROME = process.env.CHROME ?? "google-chrome", WORKERS = Number(process.env.WORKERS ?? 4), SCALE = Number(process.env.SCALE ?? 1.5);
mkdirSync(out, { recursive: true });

async function open() {
  const prof = mkdtempSync(join(tmpdir(), "obhash-film-"));
  const p = spawn(CHROME, ["--headless", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "--allow-file-access-from-files", "--hide-scrollbars", "--no-first-run", "--force-color-profile=srgb", ...(process.env.CHROME_FLAGS ?? "--enable-gpu --use-angle=gl --ignore-gpu-blocklist").split(" ").filter(Boolean), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const port = await new Promise((ok, no) => { let s = ""; p.stderr.on("data", (d) => { s += d; const m = s.match(/ws:\/\/[^:]+:(\d+)\//); if (m) ok(m[1]); }); p.on("error", no); p.on("exit", () => no(new Error("Chrome stopped: " + s))); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: SCALE, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(join(dir, "index.html")).href });
  for (let i = 0; i < 100 && !(await run("document.readyState==='complete' && !!window.seek").catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
  await run("document.fonts.load('600 20px Inter').then(()=>document.fonts.ready).then(()=>Promise.all([...document.images].map(i=>i.decode()))).then(()=>1)");
  return {
    run,
    async frame(t) { await run(`new Promise(r=>{seek(${t});requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))})`); return Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 96 })).data, "base64"); },
    async close() { ws.close(); await new Promise((r) => { p.removeAllListeners("exit"); p.on("exit", r); p.kill(); }); rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); },
  };
}

const si = process.argv.indexOf("--stills"), t0 = Date.now();
if (si > 0) {
  const b = await open();
  try { for (const t of process.argv[si + 1].split(",")) writeFileSync(join(out, `still-${Number(t).toFixed(2).padStart(5, "0")}.jpg`), await b.frame(Number(t))); } finally { await b.close(); }
} else {
  const frames = join(out, "frames"), ri = process.argv.indexOf("--range"); mkdirSync(frames, { recursive: true });
  const bs = await Promise.all(Array.from({ length: WORKERS }, open));
  try {
    const total = Math.round((await bs[0].run("DURATION")) * FPS); const [from, to] = ri > 0 ? process.argv[ri + 1].split(",").map((s) => Math.round(Number(s) * FPS)) : [0, total];
    if (ri > 0 && Array.from({ length: total }, (_, i) => i).some((i) => (i < from || i >= to) && !existsSync(join(frames, `${String(i).padStart(5, "0")}.jpg`)))) throw new Error("Some frames are missing. Run a full render first.");
    let next = from;
    await Promise.all(bs.map(async (b) => { while (next < Math.min(to, total)) { const i = next++; writeFileSync(join(frames, `${String(i).padStart(5, "0")}.jpg`), await b.frame(i / FPS)); if (i % 100 === 0) console.log(`${i}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`); } }));
    const file = join(out, "obhash-30s.mp4");
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(frames, "%05d.jpg"), "-vf", "scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", file], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("ffmpeg failed");
    console.log("Wrote", file);
  } finally { await Promise.all(bs.map((b) => b.close())); }
}
console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
