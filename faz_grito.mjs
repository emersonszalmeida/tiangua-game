// Gera a animação do motorista GRITANDO (Mixamo "Yelling"): animacao3d/sprites/grito.png e mundo_mapa_grito_folha.js. As outras animações não são tocadas.  uso: node faz_grito.mjs
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
execFileSync('node', ['faz_sprites.mjs', 'grito'], { stdio: 'inherit' });
const PARTES = { grito: [0, 7.8, 8] };   // [início, fim, quadros por segundo]
let h = fs.readFileSync('animacao3d/sprites_gera.html', 'utf8');
const tr = (a, b) => { if (!h.includes(a)) { console.log('sprites_gera.html mudou, não achei: ' + a.slice(0, 80)); process.exit(1); } h = h.replace(a, () => b); };
tr('<script src="sprites_motor.js"></script>', '<script src="sprites_motor_grito.js"></script>');
{ const i = h.indexOf('const ANIMS = {'), f = h.indexOf('\n', i); h = h.slice(0, i) + 'const PARTES = ' + JSON.stringify(PARTES) + '; const ANIMS = Object.fromEntries(Object.entries(PARTES).map(([k, [a, b, q]]) => [k, { n: Math.round((b - a) * q) + 1 }]));' + h.slice(f); }
tr('function tempos(nome) { const a = ANIMS[nome], n = a.n;', 'function tempos(nome) { const a = ANIMS[nome], n = a.n; if (PARTES[nome]) { const [i0, i1, q] = PARTES[nome]; return { t: Array.from({ length: n }, (_, i) => i0 + (i1 - i0) * i / (n - 1)), ms: Array(n).fill(Math.round(1000 / q)), loop: false }; }');
fs.writeFileSync('animacao3d/gera_grito.html', h);
const saida = execFileSync('node', ['cdpshot.mjs', pathToFileURL('animacao3d/gera_grito.html').href, 'sp_grito.png', '3', '800', '300', "new Promise(r => { const f = () => window.PRONTO ? r(window.RESULT) : setTimeout(f, 300); f(); })"], { maxBuffer: 1 << 29, timeout: 500000 }).toString();
const m = saida.match(/^pre: (".*")\r?$/m); if (!m) { console.log('sem resultado:\n' + saida.slice(0, 600)); process.exit(1); }
const A = JSON.parse(JSON.parse(m[1])).anims.grito, png = A.sheet; delete A.sheet; delete A.loop;
fs.writeFileSync('animacao3d/sprites/grito.png', Buffer.from(png.split(',')[1], 'base64'));
fs.writeFileSync('mundo_mapa_grito_folha.js', '// GERADO por faz_grito.mjs: motorista gritando (colunas = quadros, linhas = direções S, SE, E, NE, N, NW, W, SW). NÃO editar à mão.\nconst FOLHA_GRITO = ' + JSON.stringify(Object.assign(A, { ms: A.ms[0], src: png })) + ';\n');
fs.rmSync('sp_grito.png', { force: true });
console.log('grito: ' + A.frames + ' quadros, célula ' + A.cell.join('x') + ', âncora ' + A.anchor);
