// Gera as animações do CELULAR: animacao3d/sprites/celular_*.png e mundo_mapa_celular_folha.js (as folhas embutidas que o jogo usa).
// Fontes: animacao3d/mixamo/celular.js (Mixamo "Talking On A Cell Phone"), o boneco/pintura/cabeças do faz_sprites.mjs. As outras animações não são tocadas.
// Uso: node faz_celular.mjs   (abre o navegador sem janela por cerca de um minuto). Ajustes do aparelho: constante CEL no faz_sprites.mjs.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
execFileSync('node', ['faz_sprites.mjs', 'celular'], { stdio: 'inherit' });
// trechos do clipe, em segundos [início, fim, quadros por segundo]: pegar = do bolso até o aparelho na mão; ligar = mexe na tela e leva à orelha; conversa; guardar
const PARTES = { pegar: [0, 2.53, 12], ligar: [2.53, 4.27, 12], conversa: [4.27, 34.4, 6], guardar: [34.4, 37.1, 12] };
let h = fs.readFileSync('animacao3d/sprites_gera.html', 'utf8');
const tr = (a, b) => { if (!h.includes(a)) { console.log('sprites_gera.html mudou, não achei: ' + a.slice(0, 80)); process.exit(1); } h = h.replace(a, () => b); };
tr('<script src="sprites_motor.js"></script>', '<script src="sprites_motor_celular.js"></script>');
{ const i = h.indexOf('const ANIMS = {'), f = h.indexOf('\n', i); h = h.slice(0, i) + 'const PARTES = ' + JSON.stringify(PARTES) + '; const ANIMS = Object.fromEntries(Object.entries(PARTES).map(([k, [a, b, q]]) => [k, { n: Math.round((b - a) * q) + 1, fonte: "celular" }]));' + h.slice(f); }
tr('function tempos(nome) { const a = ANIMS[nome], n = a.n;', 'function tempos(nome) { const a = ANIMS[nome], n = a.n; if (PARTES[nome]) { const [i0, i1, q] = PARTES[nome]; return { t: Array.from({ length: n }, (_, i) => i0 + (i1 - i0) * i / (n - 1)), ms: Array(n).fill(Math.round(1000 / q)), loop: false }; }');
fs.writeFileSync('animacao3d/gera_celular.html', h);
const saida = execFileSync('node', ['cdpshot.mjs', pathToFileURL('animacao3d/gera_celular.html').href, 'sp_celular.png', '3', '800', '300', "new Promise(r => { const f = () => window.PRONTO ? r(window.RESULT) : setTimeout(f, 300); f(); })"], { maxBuffer: 1 << 29, timeout: 600000 }).toString();
const m = saida.match(/^pre: (".*")\r?$/m); if (!m) { console.log('sem resultado:\n' + saida.slice(0, 600)); process.exit(1); }
const R = JSON.parse(JSON.parse(m[1])), F = {};
for (const [n, A] of Object.entries(R.anims)) { const png = A.sheet; delete A.sheet; fs.writeFileSync('animacao3d/sprites/celular_' + n + '.png', Buffer.from(png.split(',')[1], 'base64')); F[n] = Object.assign({ ms1: A.ms[0] }, A, { src: png }); delete F[n].ms; delete F[n].loop; console.log(n + ': ' + A.frames + ' quadros, célula ' + A.cell.join('x')); }
fs.writeFileSync('mundo_mapa_celular_folha.js', '// GERADO por faz_celular.mjs: folhas do celular (colunas = quadros, linhas = direções S, SE, E, NE, N, NW, W, SW). NÃO editar à mão.\nconst FOLHA_CELULAR = ' + JSON.stringify(F) + ';\n');
fs.rmSync('sp_celular.png', { force: true });
