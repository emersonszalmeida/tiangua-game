// Gera mundo_mapa_transito_folha.js (carros do trânsito). uso: node faz_transito.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const d = 'carros/Realistic Car Pack - Nov 2018/OBJ/', v = (nome, modelo, corpo, cor, camisa, teto) => ({ nome, modelo, corpo, cor, camisa, teto });
const VARIANTES = [
  v('compacto_prata', 'NormalCar2', 'LightBlue', [150, 154, 160], 0x8a3b34), v('compacto_verde', 'NormalCar2', 'LightBlue', [66, 108, 82], 0xb9a27a),
  v('utilitario_branco', 'SUV', 'White', [180, 178, 170], 0x35506e), v('utilitario_grafite', 'SUV', 'White', [80, 82, 90], 0x9a8f80),
  v('taxi', 'Taxi', 'Yellow', [188, 186, 176], 0x40605a, 1.17),
  v('sedan_vinho', 'NormalCar1', 'Blue', [118, 48, 54], 0x6b6b70), v('sedan_bege', 'NormalCar1', 'Blue', [160, 140, 104], 0x2f4a3a)];
const MODELOS = Object.fromEntries([...new Set(VARIANTES.map(x => x.modelo))].map(n => [n, { obj: fs.readFileSync(d + n + '.obj', 'utf8'), mtl: fs.readFileSync(d + n + '.mtl', 'utf8') }]));
fs.writeFileSync('carros/dados_transito.js', '// GERADO por faz_transito.mjs (Quaternius Realistic Car Pack, CC0)\nconst MODELOS = ' + JSON.stringify(MODELOS) + ';\nconst VARIANTES = ' + JSON.stringify(VARIANTES) + ';\n');
const tmp = path.join(os.tmpdir(), 'transito.png');
const s = execFileSync('node', ['cdpshot.mjs', new URL('carros/gera_transito.html', import.meta.url).href, tmp, '4', '600', '400', '(async()=>{while(!window.PRONTO)await new Promise(r=>setTimeout(r,500));return window.RESULT})()'], { maxBuffer: 1 << 28, timeout: 300000 }).toString();
const m = s.match(/^pre: (".*")$/m); if (!m) { console.log(s.slice(0, 2000)); throw new Error('sem resultado'); }
const r = JSON.parse(m[1]); if (r.startsWith('ERRO')) throw new Error(r);
const l = JSON.parse(r); fs.writeFileSync('mundo_mapa_transito_folha.js', '// GERADO por faz_transito.mjs: folhas dos carros do trânsito\nconst TRANSITO_FOLHAS = ' + JSON.stringify(l) + ';\n');
for (const c of l) console.log(c.nome, c.cell.join('x'), 'meio', c.meio, 'larg', c.largura, Math.round(c.src.length / 1024) + ' KB');
