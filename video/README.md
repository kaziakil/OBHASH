# OBHASH product film

A 30 second, 1920x1080, silent film, built as a web page and rendered to MP4. No npm packages. Needs Node 22+, Google Chrome and ffmpeg.

```bash
node render.mjs                  # full film: out/obhash-30s.mp4
node render.mjs --range 8.3,11   # re-render only those seconds, after a full render
node render.mjs --stills 9,15    # single frames: out/still-*.jpg
```

`python3 soundtrack.py` (needs numpy) adds the soundtrack and writes `out/obhash-30s-music-v2.mp4`, leaving the silent film as it is. Run it again after each full render. It uses recorded piano, strings, bass and percussion, plus typing, card and counter sounds timed to the picture. If you change timings in `film.js`, change the matching times there too. The recordings in `assets/sounds` are trimmed from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0, piano sampled by Simon Dalzell of Ivy Audio).

**Voiceover:** `voice.py` generates the spoken lines (setup is in the file), then `python3 soundtrack.py --voice af_bella` writes `out/obhash-30s-voice-af_bella.mp4`. The voice is AI-generated with Kokoro (Apache 2.0).

- **Live preview:** open `index.html#play` in Chrome.
- **Copy, timing and camera:** `film.js`, one `shot(start, end, ...)` block per scene. Times are in seconds.
- **Colours and layout:** `style.css`.
- **Learner and scores are examples.** They match the landing page sample (48 to 74 in 6 weeks). Starting score: 40% x 60 + 60% x 40 = 48.
- **Reference:** [reference-video-analysis.md](../obhash/docs/reference-video-analysis.md).
