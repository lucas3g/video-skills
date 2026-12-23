"""Narração expressiva local. stdin: texto. uso: qwen_voz.py saida.wav "descrição da voz" [semente]"""
import sys, os, time
os.environ.setdefault("HF_HOME", os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos", "hf")); os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
import torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(8); torch.manual_seed(int(sys.argv[3]) if len(sys.argv) > 3 else 1)
t = time.time(); m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32); print("carregou", round(time.time() - t), "s", flush=True); t = time.time()
w, sr = m.generate_voice_design(text=sys.stdin.read().strip(), language="Portuguese", instruct=sys.argv[2])
sf.write(sys.argv[1], w[0], sr); print(f"{len(w[0]) / sr:.1f}s de áudio em {time.time() - t:.0f}s")
