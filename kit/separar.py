"""Separa voz e instrumental com um modelo MDX-Net em ONNX. uso: separar.py entrada.wav voz.wav base.wav [mdx|umx] (wav 44100 estéreo s16)
mdx: melhor qualidade, licença do modelo não declarada. umx: Open-Unmix HQ, licença MIT."""
import sys, wave, os
import numpy as np, onnxruntime as ort
AQUI = os.path.dirname(os.path.abspath(__file__))
NF, HOP, DF, DT = 7680, 1024, 3072, 256
JAN = np.hanning(NF + 1)[:-1].astype(np.float32); TRIM = NF // 2; CH = HOP * (DT - 1); GEN = CH - 2 * TRIM
def ler(f):
    with wave.open(f) as w:
        assert w.getframerate() == 44100 and w.getnchannels() == 2 and w.getsampwidth() == 2, "esperado wav 44100 estéreo 16 bits"
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).T.astype(np.float32) / 32768
def gravar(f, x):
    with wave.open(f, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes((np.clip(x, -1, 1).T * 32767).astype(np.int16).tobytes())
def stft(x):
    p = np.pad(x, ((0, 0), (TRIM, TRIM)), mode="reflect")
    q = np.stack([p[:, i * HOP:i * HOP + NF] * JAN for i in range(DT)], 1)
    s = np.fft.rfft(q, axis=-1)[:, :, :DF].transpose(0, 2, 1)
    return np.stack([s[0].real, s[0].imag, s[1].real, s[1].imag]).astype(np.float32)[None]
def istft(y):
    s = np.zeros((2, DT, NF // 2 + 1), np.complex64)
    s[0, :, :DF] = (y[0] + 1j * y[1]).T; s[1, :, :DF] = (y[2] + 1j * y[3]).T
    q = np.fft.irfft(s, n=NF, axis=-1) * JAN
    o = np.zeros((2, CH + NF), np.float32); n = np.zeros(CH + NF, np.float32)
    for i in range(DT): o[:, i * HOP:i * HOP + NF] += q[:, i]; n[i * HOP:i * HOP + NF] += JAN ** 2
    return (o / np.maximum(n, 1e-8))[:, TRIM:TRIM + CH]
ent, sv, sb = sys.argv[1:4]
x = ler(ent); n = x.shape[1]
if len(sys.argv) > 4 and sys.argv[4] == "umx":
    N, R = 4096, 1024; J = np.hanning(N + 1)[:-1].astype(np.float32); u = ort.InferenceSession(os.path.join(AQUI, "modelos", "umx-voz.onnx"), providers=["CPUExecutionProvider"]); nm = u.get_inputs()[0].name
    p = np.pad(x, ((0, 0), (N // 2, N // 2 + R)), mode="reflect"); T = 1 + (p.shape[1] - N) // R; E = np.stack([np.fft.rfft(p[:, i * R:i * R + N] * J, axis=-1) for i in range(T)], -1).astype(np.complex64)
    A = np.abs(E); V = np.zeros_like(A); W = np.zeros(T, np.float32); B, S2 = 1290, 1204  # blocos de 30 s com 2 s de emenda
    for i in range(0, T, S2):
        a = A[:, :, i:i + B]; w = np.minimum(1, np.minimum(np.arange(1, a.shape[2] + 1), np.arange(a.shape[2], 0, -1)) / 86).astype(np.float32); V[:, :, i:i + B] += u.run(None, {nm: a[None]})[0][0] * w; W[i:i + B] += w; print(f"{min(T, i + B)}/{T}", flush=True)
        if i + B >= T: break
    V /= W; m = V ** 2 / np.maximum(V ** 2 + np.maximum(A - V, 0) ** 2, 1e-10); Y = E * m; o = np.zeros_like(p); d = np.zeros(p.shape[1], np.float32)
    for i in range(T): o[:, i * R:i * R + N] += np.fft.irfft(Y[:, :, i], n=N, axis=-1) * J; d[i * R:i * R + N] += J ** 2
    v = (o / np.maximum(d, 1e-6))[:, N // 2:N // 2 + n]; gravar(sv, v); gravar(sb, x - v); print("ok"); sys.exit()
sess = ort.InferenceSession(os.path.join(AQUI, "modelos", "separador.onnx"), providers=["CPUExecutionProvider"]); nome = sess.get_inputs()[0].name
pad = GEN - n % GEN; m = np.concatenate([np.zeros((2, TRIM), np.float32), x, np.zeros((2, pad + TRIM), np.float32)], 1)
sai = []; tot = (n + pad) // GEN
for k in range(tot):
    e = stft(m[:, k * GEN:k * GEN + CH]); e[:, :, :3] = 0
    sai.append(istft(sess.run(None, {nome: e})[0][0])[:, TRIM:-TRIM])
    if k % 5 == 0: print(f"{k + 1}/{tot}", flush=True)
v = np.concatenate(sai, 1)[:, :n] * 1.009
gravar(sv, v); gravar(sb, x - v); print("ok")
