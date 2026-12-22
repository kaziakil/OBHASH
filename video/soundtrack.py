"""Soundtrack: real recorded instruments (VSCO 2 Community Edition, CC0) plus sounds tied to on-screen events.
Usage: python3 soundtrack.py                    (needs numpy and ffmpeg) -> out/obhash-30s-music-v2.mp4
       python3 soundtrack.py --voice af_bella   adds the voiceover made by voice.py -> out/obhash-30s-voice-af_bella.mp4
Event times below come from film.js: shot start + the local time used in that shot's up(t)."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

SR, LEN = 48000, 30.0
N = int(SR * LEN)
HERE = Path(__file__).parent; OUT, SND = HERE / "out", HERE / "assets" / "sounds"
rng = np.random.default_rng(11)
HALF = 30 / 100.75                      # half a beat; this tempo lands on the film's cuts
at = lambda k: 1.8 + k * HALF           # grid step -> seconds

_c = {}
def load(name):
    if name not in _c:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SND / f"{name}.ogg"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
        x = np.frombuffer(r, "<f4").reshape(-1, 2).astype(float); _c[name] = x / np.abs(x).max()
    return _c[name]
KEYS = {}
for f in SND.glob("*_*.ogg"): a, m = f.stem.split("_"); KEYS.setdefault(a, []).append(int(m))
def note(inst, midi):
    m = min(KEYS[inst], key=lambda q: abs(q - midi)); return resample(load(f"{inst}_{m}"), 2 ** ((midi - m) / 12))
def resample(x, r):
    if abs(r - 1) < 1e-6: return x
    p = np.arange(0, len(x) - 2, r); return np.stack([np.interp(p, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)

bus = {k: np.zeros((N + SR * 3, 2)) for k in ("music", "room", "fx", "fxroom")}
def put(x, t, gain, pan=0.0, room=0.25, fx=False, dur=None, fade=0.12, attack=0.0):
    if dur: x = x[: int((dur + fade) * SR)].copy()
    x = x.copy(); n = min(int(fade * SR), len(x)); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
    if attack: a = min(int(attack * SR), len(x)); x[:a] *= (np.linspace(0, 1, a)[:, None]) ** 1.3
    i = max(0, int(t * SR)); x = x[: N + SR * 3 - i] * gain * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    a, b = ("fx", "fxroom") if fx else ("music", "room")
    bus[a][i : i + len(x)] += x; bus[b][i : i + len(x)] += x * room
hum = lambda s=0.007: float(rng.normal(0, s))        # small, uneven human timing
vel = lambda g, s=0.1: g * float(1 + rng.normal(0, s))

# ---------------------------------------------------------------- music (D major)
# grid step, bass, left hand (piano), strings, plucked tones
CH = [(0, 38, (50, 57, 66), (50, 57, 66), (62, 66, 69)), (11, 35, (47, 54, 62), (47, 54, 62), (62, 66, 71)), (22, 31, (43, 50, 59), (43, 50, 59), (59, 62, 66)),
      (31, 33, (45, 52, 61), (45, 52, 61), (61, 64, 69)), (40, 35, (47, 54, 62), (47, 54, 62), (62, 66, 71)), (50, 31, (43, 50, 59), (43, 55, 62), (62, 67, 71)),
      (61, 28, (40, 52, 59), (40, 55, 64), (64, 67, 71)), (69, 31, (43, 50, 59), (43, 59, 66), (62, 67, 71)), (79.58, 33, (45, 52, 62), (45, 57, 64), (62, 64, 69)), (88, 38, (38, 45, 50), (50, 57, 66), ())]
MEL = [(2, 69), (4, 74), (7, 78), (11, 78), (13, 76), (16, 74), (19, 71), (22, 74), (25, 71), (27, 69), (31, 69), (33, 73), (36, 76), (40, 78), (42, 76), (45, 74), (47, 71),
       (50, 74), (53, 78), (55, 79), (58, 78), (61, 76), (64, 79), (66, 78), (69, 83), (72, 81), (74, 79), (76, 78), (79.58, 76), (83, 74), (85, 73)]
put(note("piano1", 62), 0.25, 0.2, -0.1, 0.5); put(note("piano1", 69), 0.85, 0.17, 0.1, 0.5)   # two soft notes as the page fades in
for i, (k, b, lh, st, pz) in enumerate(CH):
    t = at(k); end = at(CH[i + 1][0]) if i + 1 < len(CH) else LEN + 1; last = i == len(CH) - 1
    if last: break
    for j, m in enumerate(lh):                         # left hand: gently broken chord
        put(note("piano1", m), t + j * HALF + hum(), vel(0.30 if j == 0 else 0.22), -0.25, 0.3, dur=end - t - j * HALF + 0.15, fade=0.35)
    steps = [q for q in np.arange(np.ceil(k) + 4, CH[i + 1][0] - 0.5, 2)]
    for n, q in enumerate(steps): put(note("piano1", lh[1 + n % 2]), at(q) + hum(), vel(0.15), -0.2, 0.3, dur=1.2, fade=0.3)
    if k >= 22:                                        # bowed strings enter softly and grow
        g = np.interp(k, [22, 50, 69, 80], [0.05, 0.085, 0.125, 0.10])
        put(note("cello", st[0]), t - 0.06, g * 1.1, -0.3, 0.6, dur=end - t + 0.1, fade=0.6, attack=0.45)
        for j, m in enumerate(st[1:]): put(note("violin" if m >= 55 else "cello", m), t - 0.06, g, (0.35, 0.1)[j], 0.6, dur=end - t + 0.1, fade=0.6, attack=0.5)
    if k >= 11:
        for q in np.arange(np.ceil(k), CH[i + 1][0] - 0.4):   # plucked groove, never quite identical
            q = int(q); s = (q - int(np.ceil(k))) % 8
            if s in (0, 3, 6): put(note("bass", b if b >= 28 else b + 12), at(q) + hum(0.005), vel(0.34 if s == 0 else 0.22), 0, 0.12, dur=0.8, fade=0.25)
            if k < 79 and (s in (2, 5, 7) or (k >= 50 and s == 4)): put(note(f"vpizz{1 + q % 2}", pz[(q * 2 + s) % 3]), at(q) + hum(), vel(0.17, 0.18), 0.4, 0.45)
            if 31 <= k < 79:
                if s in (0, 4): put(load("drum2" if s else "drum3"), at(q) + hum(0.004), vel(0.24 if s == 0 else 0.17), 0, 0.12)
            if 40 <= k < 79: put(load(f"shaker{1 + int(rng.integers(8))}"), at(q) + hum(0.006), vel(0.075 if q % 2 else 0.035, 0.2), 0.3, 0.2)
for k, m in MEL:
    strong = k >= 50; put(note("piano2" if strong else "piano1", m), at(k) + hum(), vel(0.27 if strong else 0.33, 0.07), 0.12, 0.42, dur=2.4, fade=0.8)
    if 69 <= k < 79: put(note("violin", m - 12), at(k) - 0.05, 0.075, 0.3, 0.6, dur=1.0, fade=0.5, attack=0.2)
for j, m in enumerate((38, 45, 50, 57, 62, 66, 69, 74)):     # final chord, rolled by hand under the logo
    put(note("piano2" if m > 60 else "piano1", m), 28.0 + j * 0.052 + hum(0.004), vel(0.25, 0.05), (j - 3.5) * 0.06, 0.5)
put(note("bass", 38), 28.0, 0.34, 0, 0.2); put(load("drum3"), 28.0, 0.22, 0, 0.3)
for m, p in ((50, -0.3), (57, 0), (66, 0.3)): put(note("violin" if m > 55 else "cello", m), 27.95, 0.085, p, 0.6, dur=1.6, fade=0.9, attack=0.4)

# ---------------------------------------------------------------- sounds matched to the picture
def air(d, f0, f1, shape=0.5):                         # paper / air movement: noise whose brightness moves f0 -> f1
    n = int(d * SR); fr = np.fft.rfftfreq(2048, 1 / SR); y = np.zeros((n + 2048, 2)); w = np.hanning(2048)
    for i in range(0, n, 512):
        f = f0 * (f1 / f0) ** (i / n); s = np.exp(-0.5 * (np.log(np.maximum(fr, 20) / f) / 0.55) ** 2)
        for c in (0, 1): y[i : i + 2048, c] += np.fft.irfft(np.fft.rfft(rng.standard_normal(2048)) * s) * w
    y = y[:n]; p = np.arange(n) / n; return y / np.abs(y).max() * (np.where(p < shape, p / shape, (1 - p) / (1 - shape)) ** 1.6)[:, None]
def key(t, g=1.0, pan=0.0):                            # one keystroke: a short finger tap, slightly different each time
    x = resample(load(f"tap{1 + int(rng.integers(4))}"), float(rng.uniform(1.9, 2.5))); x = x[: int(0.05 * SR)]
    x = x - np.stack([np.convolve(x[:, c], np.ones(40) / 40, "same") for c in (0, 1)], 1); put(x / np.abs(x).max(), t, 0.10 * g * rng.uniform(0.7, 1.1), pan, 0.12, True, fade=0.02)
def typing(text, t, d, pan):
    for i, ch in enumerate(text): key(t + (i + 0.5) / len(text) * d + hum(0.004), 0.75 if ch == " " else 1, pan)
def land(t, midi, pan=0.0, g=1.0):                     # a card touching down: air, soft thud, plucked note in the current chord
    put(air(0.24, 700, 2600, 0.8), t - 0.24, 0.035 * g, pan, 0.2, True)
    put(load("drum1"), t, 0.26 * g, pan * 0.5, 0.15, True); put(resample(load("tap3"), 1.15), t, 0.11 * g, pan, 0.2, True)
    put(note("cpizz1" if midi < 64 else "vpizz1", midi), t, 0.25 * g, pan, 0.45, True)
def chime(t, midi, g=0.1, pan=0.1): put(note("glock", midi), t, g, pan, 0.6, True, dur=2, fade=0.8)
def click(t, g=1.0): put(resample(load("tap1"), 1.7), t, 0.22 * g, 0, 0.15, True, dur=0.06, fade=0.03)
def count(t, d, a, b, g=1.0):                          # one tick per change of the number, so it slows as the number does
    prev = a
    for q in np.arange(0, d, 1 / 60):
        v = round(a + (b - a) * (1 - (1 - q / d) ** 3))
        if v != prev and (v % 2 == 0 or q > d * 0.45): key(t + q, 0.75 * g, 0.0)
        prev = v
HIT = 0.26                                             # drop(): moment a card first reaches the surface

put(air(1.0, 500, 3200, 0.7), 1.86, 0.10, -0.1, 0.25, True); put(load("drum1"), 2.78, 0.2, 0.2, 0.15, True)       # prompt bar unrolls, then lies flat
typing("Get me job-ready as a Data Analyst", 3.0, 1.05, -0.12)
click(4.31, 1.3); put(air(0.95, 350, 4200, 0.45), 4.27, 0.12, 0, 0.5, True); chime(4.4, 78, 0.08); chime(4.52, 81, 0.07)  # send, light wave
for i, m in enumerate((59, 62, 66)):
    put(air(0.35, 2600, 4800, 0.3), 5.25 + i * 0.5, 0.045, -0.45, 0.1, True)                                       # highlighter on the CV
    land(5.5 + i * 0.5 + HIT, m, 0.3)
land(7.05 + HIT, 71, 0.3); land(8.75 + HIT, 50, 0.35); click(9.76, 1.4)                                            # match, AI off, answer chosen
count(11.15, 1.2, 0, 48); [put(air(0.7, 260, 900, 0.7), 11.35 + i * 0.22, 0.05, 0.4, 0.2, True) for i in (0, 1)]; chime(12.35, 76, 0.07)
for i, m in enumerate((59, 62, 66, 69, 71)): land(13.75 + i * 0.11 + HIT, m, -0.2 + i * 0.1, 0.6)                 # rows
put(air(0.8, 600, 2200, 0.5), 14.95, 0.08, 0, 0.3, True)
for i in range(5): put(load("drum1"), 14.95 + i * 0.07 + 0.66, 0.15, -0.2 + i * 0.1, 0.15, True); put(resample(load("tap3"), 1.3), 14.95 + i * 0.07 + 0.66, 0.08, 0, 0.15, True)
click(16.97, 0.8); land(17.65 + HIT, 62, -0.15); typing("The left side, so LEFT JOIN", 18.4, 0.55, 0.3); land(19.1 + HIT, 67, -0.2); chime(19.42, 74, 0.06)
for i, m in enumerate((64, 67, 71, 76)): click(20.47 + i * 0.3, 0.9); put(note("vpizz2", m), 20.47 + i * 0.3, 0.24, -0.3, 0.45, True)   # lessons ticked, rising
land(21.5 + HIT, 71, 0.3); chime(21.8, 76, 0.06)
put(air(0.3, 3000, 5200, 0.3), 22.7, 0.07, -0.3, 0.1, True)                                                         # 48 struck out
count(22.9, 1.15, 48, 74, 1.1); land(24.0 + HIT, 74, -0.1); chime(24.26, 78, 0.10); chime(24.38, 83, 0.09)           # result
land(25.7 + HIT, 57, -0.2, 1.15); chime(25.98, 81, 0.08); [click(25.9 + i * 0.16, 0.55) for i in range(3)]; land(26.5 + HIT, 69, 0.1)
put(air(1.25, 420, 1500, 0.75), 26.8, 0.07, 0, 0.4, True)                                                            # camera pulls back
click(28.42, 0.5); chime(28.45, 86, 0.05)
# Real cymbal swell, reversed-feel crescendos into the result and the logo (cut at their loudest point).
sw = load("swell"); pk = int(np.argmax(np.convolve(np.abs(sw[:, 0]), np.ones(2400) / 2400, "same")))
for t, d, g in ((at(69), 1.5, 0.06), (28.0, 1.7, 0.075)): put(sw[max(0, pk - int(d * SR)) : pk + int(0.5 * SR)], t - min(d, pk / SR), g, 0, 0.4, dur=min(d, pk / SR), fade=0.5, attack=0.8)

# ---------------------------------------------------------------- one small room for everything, then the master
def room(x, secs, seed):
    r = np.random.default_rng(seed); L = int(secs * SR); t = np.arange(L) / SR; size = 1 << int(np.ceil(np.log2(len(x) + L))); y = np.zeros_like(x)
    fr = np.fft.rfftfreq(size, 1 / SR); damp = 1 / np.sqrt(1 + (fr / 4200) ** 2) * (fr / np.sqrt(fr ** 2 + 180 ** 2))
    for c in (0, 1):
        ir = r.standard_normal(L) * np.exp(-6.9 * t / secs) * np.clip((t - 0.008) / 0.01, 0, 1)
        for d, g in ((0.011, 9), (0.019, 7), (0.029, 5)): ir[int((d + c * 0.0017) * SR)] += g
        ir /= np.sqrt((ir ** 2).sum()); y[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size) * damp, size)[: len(x)]
    return y
music = bus["music"] + 0.9 * room(bus["room"], 1.5, 3); fx = bus["fx"] + 0.8 * room(bus["fxroom"], 0.8, 4)
fx = fx * 2.1                                         # picture sounds sit just under the music
VOICE = sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else None
mix = (music + fx)[:N]; tl = np.arange(N) / SR
mix *= (np.clip(tl / 0.05, 0, 1) * np.clip((LEN - tl) / 0.9, 0, 1) ** 1.2)[:, None]
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print(f"music {rms(music[:N]):.1f} dB, picture sounds {rms(fx[:N]):.1f} dB, peak {np.abs(mix).max():.2f}")

ff = lambda *a, **k: subprocess.run(["ffmpeg", "-hide_banner", "-y", *map(str, a)], check=True, capture_output=True, **k).stderr.decode()
raw = ("-f", "f32le", "-ar", SR, "-ac", 2, "-i", "-"); 
EQ, GOAL, NEW = "highpass=f=35,bass=g=-4:f=110,treble=g=6:f=2600,", -17, "obhash-30s-music-v2"
def through(x, af):                                    # run audio through ffmpeg filters
    r = subprocess.run(["ffmpeg", "-v", "error", *map(str, raw), "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "2", "-"], input=x.astype("<f4").tobytes(), check=True, capture_output=True).stdout
    y = np.zeros((N, 2)); z = np.frombuffer(r, "<f4").reshape(-1, 2)[:N]; y[: len(z)] = z; return y
if VOICE:
    # Start of each line. "go" meets the send click, "Forty-eight" and "Seventy-four" meet the final numbers.
    START = {"af_bella": [0.4, 2.5, 5.4, 8.5, 11.65, 13.95, 17.0, 20.2, 22.5, 25.7, 28.2]}[VOICE]
    vo, busy = np.zeros((N, 2)), np.zeros(N)
    for i, t in enumerate(START, 1):
        b = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "assets" / "voice" / VOICE / f"{i:02d}.wav"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
        x = np.frombuffer(b, "<f4").reshape(-1, 2).astype(float); loud = x[np.abs(x[:, 0]) > 0.03]
        x = x * 0.2 / np.sqrt((loud ** 2).mean()); a = int(t * SR); x = x[: N - a]; vo[a : a + len(x)] += x; busy[max(0, a - int(0.08 * SR)) : a + len(x)] = 1
    vo = through(vo, "highpass=f=85,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3400:t=q:w=1:g=3,acompressor=threshold=-17dB:ratio=3:attack=6:release=90:makeup=1.6,treble=g=2:f=8000")
    vo += 0.05 * room(vo, 0.45, 5)
    w = int(0.16 * SR); duck = np.convolve(np.pad(busy, w), np.hanning(w) / np.hanning(w).sum(), "same")[w:-w]
    gain = lambda idle, talk: (10 ** ((idle + (talk - idle) * duck) / 20))[:, None]
    fade = (np.clip(tl / 0.05, 0, 1) * np.clip((LEN - tl) / 0.9, 0, 1) ** 1.2)[:, None]
    bed = through(music[:N] * fade * gain(-3, -14) + fx[:N] * fade * gain(-1, -8), EQ[:-1])
    on = busy > 0; print(f"while talking: voice {rms(vo[on]):.1f} dB, everything else {rms(bed[on]):.1f} dB")
    mix = vo + bed; EQ, GOAL, NEW = "", -15, f"obhash-30s-voice-{VOICE}"
data = (mix / np.abs(mix).max() * 0.8).astype("<f4").tobytes()
chain = f"{EQ}acompressor=threshold=-20dB:ratio=2:attack=25:release=220:knee=6,loudnorm=I={GOAL}:TP=-1.5:LRA=11"
m = json.loads(re.findall(r"\{[^{}]*\}", ff(*raw, "-af", chain + ":print_format=json", "-f", "null", "-", input=data))[-1])
wav, film, new = OUT / f"{NEW}.wav", OUT / "obhash-30s.mp4", OUT / f"{NEW}.mp4"
ff(*raw, "-af", f"{chain}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true", "-ar", SR, "-c:a", "pcm_s24le", wav, input=data)
ff("-i", film, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-t", LEN, "-movflags", "+faststart", new)
print("Wrote", new)
