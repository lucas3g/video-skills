import sys, os, re, wave
import numpy as np
from kokoro_onnx import Kokoro
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos"); k = Kokoro(os.path.join(M, "kokoro.onnx"), os.path.join(M, "kokoro-vozes.bin"))
sr = 24000; o = []
for f in re.split(r"(?<=[.!?…])\s+", sys.stdin.read().strip()):  # frase a frase: pausa controlada e sem limite de tamanho
    if f: a, sr = k.create(f, voice=sys.argv[1], speed=float(sys.argv[2]), lang="pt-br"); o += [a, np.zeros(int(sr * .22), a.dtype)]
with wave.open(sys.argv[3], "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(np.concatenate(o[:-1]), -1, 1) * 32767).astype("<i2").tobytes())
