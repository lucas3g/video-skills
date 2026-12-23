// Instala as skills na conta atual do Claude Code e prepara o kit.
// node instalar.mjs                 instala na conta atual (CLAUDE_CONFIG_DIR ou ~/.claude) e baixa as dependências
// node instalar.mjs --destino PASTA instala em outra pasta de configuração (repita para várias contas)
// node instalar.mjs --listar        mostra as contas encontradas nesta máquina
// node instalar.mjs --so-skills     não baixa nada (o kit já está pronto neste computador)
// Repassados ao kit: --sem-blender --sem-biblioteca --voz-natural
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), CASA = path.join(os.homedir(), '.claude'), KIT = path.join(CASA, 'video-kit');
const perfis = path.join(process.env.APPDATA || '', 'app.lume.desktop/profiles'), contas = [CASA, ...(process.env.APPDATA && fs.existsSync(perfis) ? fs.readdirSync(perfis).map(p => path.join(perfis, p)).filter(p => fs.statSync(p).isDirectory()) : [])];
const skills = fs.readdirSync(path.join(AQUI, 'skills')), atual = path.resolve(process.env.CLAUDE_CONFIG_DIR || CASA);
if (a.includes('--listar')) { for (const c of contas) console.log(`${skills.every(s => fs.existsSync(path.join(c, 'skills', s))) ? 'instalado ' : 'sem skills'} ${c}${path.resolve(c) === atual ? '   <- conta atual' : ''}`); process.exit(); }
const destinos = a.flatMap((x, i) => x === '--destino' ? [path.resolve(a[i + 1] || '.')] : []); if (!destinos.length) destinos.push(atual);
fs.mkdirSync(KIT, { recursive: true }); fs.cpSync(path.join(AQUI, 'kit'), KIT, { recursive: true }); console.log('kit em ' + KIT);
for (const d of destinos) { if (!fs.existsSync(d)) { console.error('pasta não existe: ' + d); process.exitCode = 1; continue; } for (const s of skills) fs.cpSync(path.join(AQUI, 'skills', s), path.join(d, 'skills', s), { recursive: true }); console.log(`${skills.length} skills em ${path.join(d, 'skills')}`); }
if (!a.includes('--so-skills')) { const extra = a.filter(x => ['--sem-blender', '--sem-biblioteca', '--voz-natural'].includes(x)); process.exitCode = spawnSync(process.execPath, [path.join(KIT, 'instalar.mjs'), ...extra], { stdio: 'inherit' }).status ?? 1; }
console.log('Abra uma sessão nova do Claude Code para as skills aparecerem.');
