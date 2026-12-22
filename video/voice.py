"""Generates the voiceover lines with Kokoro (open model, Apache 2.0) into assets/voice/<voice>/NN.wav.
Setup (Python 3.10-3.13): pip install kokoro-onnx soundfile, then download kokoro-v1.0.onnx and voices-v1.0.bin
from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Usage: python voice.py MODEL.onnx VOICES.bin af_bella      then: python3 soundtrack.py --voice af_bella"""
import sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

NAME = "ˈoʊbɑːʃ"   # how the voice says OBHASH: "OH-bahsh"
LINES = ["Do you want that dream job?", "Just tell Obhash your goal, and hit go!", "It finds the skills hiding in your CV!", "Then, a real test. No AI help!",
         "Forty-eight? That's just the start!", "See every gap, weakest skills first!", "Your coach gives you hints, not answers!", "Six weeks. Real progress!",
         "Test again, and... boom! Seventy-four!", "Verified proof, anyone can check!", "Check your readiness, free!"]
SPEED = {1: 0.85}   # short lines get rushed, so slow them down (line number: speed)
k = Kokoro(sys.argv[1], sys.argv[2]); say = lambda t: k.tokenizer.phonemize(t, "en-us").strip()
for v in sys.argv[3:]:
    out = Path(__file__).parent / "assets" / "voice" / v; out.mkdir(parents=True, exist_ok=True)
    for i, t in enumerate(LINES, 1):
        x, sr = k.create(say(t).replace(say("Obhash"), NAME), voice=v, speed=SPEED.get(i, 1.0), is_phonemes=True, trim=False)
        loud = np.nonzero(np.abs(x) > 0.004)[0]; x = x[max(0, loud[0] - 960) : loud[-1] + 1920]   # keep soft first and last sounds
        sf.write(out / f"{i:02d}.wav", x, sr); print(v, i, f"{len(x) / sr:.2f}s")
