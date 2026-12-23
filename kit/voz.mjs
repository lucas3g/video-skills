// Narração. node voz.mjs "texto" voz.wav [--voz ...] [--ritmo 1.0] [--estilo "como falar"] [--semente 1] | --arquivo texto.txt
//   natural        : local e expressiva (Qwen3-TTS, Apache 2.0). --estilo descreve pessoa e entonação. Lenta: minutos por reel.
//   gemini[:Nome]  : online, muito expressiva. Exige GEMINI_API_KEY e envia o texto ao Google. Nomes: Sulafat, Aoede, Leda, Laomedeia, Kore...
//   faber | dora | alex | santa : locais e rápidas, entonação mais plana. Boas para rascunho de tempos.
import fs from 'node:fs'; import path from 'node:path';
import { args, run, ff, KIT, morrer, info } from './lib.mjs'; import { gemini } from './gemini_voz.mjs';
const o = args({ ritmo: 1, voz: 'faber', semente: 1 }); const texto = (o.arquivo ? fs.readFileSync(o.arquivo, 'utf8') : o._.shift())?.replace(/\s+/g, ' ').trim(), sai = o._[0] || 'voz.wav'; if (!texto) morrer('sem texto');
const KK = { dora: 'pf_dora', alex: 'pm_alex', santa: 'pm_santa' }, [v, nome] = o.voz.split(':'); if (!['faber', 'natural', 'gemini'].includes(v) && !KK[v]) morrer('vozes: natural, gemini[:Nome], faber, ' + Object.keys(KK).join(', '));
const PADRAO = 'Mulher brasileira de uns 28 anos, sotaque de São Paulo, voz calorosa e natural, como uma criadora de conteúdo contando uma novidade para uma amiga. Tom animado e espontâneo, sorriso na voz, ritmo de conversa com variação de entonação, sem parecer locutora.';
const venv = n => [path.join(KIT, n, 'Scripts/python.exe'), path.join(KIT, n, 'bin/python')].find(fs.existsSync) || morrer(`ambiente ${n} ausente: rode instalar.mjs`);
const bruto = path.resolve(sai) + '.bruto.wav', op = { input: texto + '\n', env: { ...process.env, PYTHONUTF8: '1' } }, expressiva = v === 'natural' || v === 'gemini';
if (v === 'gemini') await gemini(texto, bruto, { voz: nome, estilo: o.estilo || 'conversa animada e espontânea em português do Brasil, contando uma novidade para uma amiga' });
else if (v === 'natural') run(venv('venv-voz'), [path.join(KIT, 'qwen_voz.py'), bruto, o.estilo || PADRAO, String(o.semente)], op);
else if (KK[v]) run(venv('venv'), [path.join(KIT, 'kokoro_voz.py'), KK[v], String(o.ritmo), bruto], op);
else run(venv('venv'), ['-m', 'piper_tts', '-m', path.resolve(o.modelo || path.join(KIT, 'modelos/voz-faber.onnx')), '-f', bruto, '--length-scale', String(1 / o.ritmo), '--sentence-silence', '0.25'], op);
// nas expressivas a dinâmica é parte da naturalidade: só nivela; nas planas, comprime um pouco para dar presença
ff(['-v', 'error', '-i', bruto, '-af', (expressiva ? `silenceremove=start_periods=1:start_threshold=-50dB,highpass=f=60${o.ritmo !== 1 ? `,rubberband=tempo=${o.ritmo}:formant=preserved` : ''}` : 'highpass=f=70,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=8:release=120') + ',loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', 48000, '-ac', 1, sai]); fs.rmSync(bruto);
console.log(`${sai} ${info(sai).dur.toFixed(2)}s`);
