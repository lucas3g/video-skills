// Narração pelo Gemini TTS (online). O texto é enviado ao Google; no plano grátis ele pode ser usado para melhorar produtos.
// A chave vem só da variável de ambiente GEMINI_API_KEY; nunca é gravada nem impressa.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import { morrer } from './lib.mjs';
export function chave() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  if (process.platform !== 'win32') return ''; // no Windows, lê a variável do usuário mesmo se o app foi aberto antes de ela existir
  return String(spawnSync('powershell', ['-NoProfile', '-c', "[Environment]::GetEnvironmentVariable('GEMINI_API_KEY','User')"], { windowsHide: true }).stdout || '').trim();
}
export async function gemini(texto, sai, { voz = 'Sulafat', estilo = '', modelo = 'gemini-3.8-flash-tts' } = {}) {
  const k = chave(); if (!k) morrer('falta a variável GEMINI_API_KEY. Crie a chave em https://aistudio.google.com/apikey');
  const corpo = { model: modelo, input: [{ type: 'user_input', content: [{ type: 'text', text: texto, ...(estilo ? { annotations: [{ type: 'speech_metadata', style: estilo }] } : {}) }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: voz }] } };
  for (let n = 0; ; n++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(180000) }), t = await r.text();
    if (r.ok) { let b = null; const acha = o => { if (b || !o || typeof o !== 'object') return; for (const v of Object.values(o)) { if (typeof v === 'string' && v.length > 4000 && /^[A-Za-z0-9+/_=-]+$/.test(v)) { b = Buffer.from(v, 'base64'); return; } acha(v); } }; acha(JSON.parse(t)); if (!b) morrer('o Gemini respondeu sem áudio: ' + t.slice(0, 300)); if (b.toString('latin1', 0, 4) !== 'RIFF') morrer('formato de áudio inesperado'); fs.writeFileSync(sai, b); return; }
    let m = t; try { const j = JSON.parse(t); m = (Array.isArray(j) ? j[0] : j).error?.message || t; } catch {}
    if ((r.status === 429 || r.status >= 500) && n < 2) { await new Promise(ok => setTimeout(ok, 8000 * (n + 1))); continue; }
    await new Promise(ok => setTimeout(ok, 150)); morrer(`Gemini ${r.status}: ${m.slice(0, 400)}${r.status === 429 ? ' (limite do plano grátis: espere ou use outra voz)' : ''}`);
  }
}
