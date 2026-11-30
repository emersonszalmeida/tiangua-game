// Gera a animação de DEITAR NA CAMA: animacao3d/sprites/deitar.png e mundo_mapa_deitar_folha.js (a folha embutida que o jogo usa).
// Fontes: animacao3d/mixamo/deitar.js (Mixamo "Lying Down"), o boneco/pintura/cabeças do faz_sprites.mjs. As outras animações não são tocadas.
// Uso: node faz_deitar.mjs   (abre o navegador sem janela por alguns segundos). Ajustes: constante DEIT no faz_sprites.mjs.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
execFileSync('node', ['faz_sprites.mjs', 'deitar'], { stdio: 'inherit' });
// a cabeça é sempre a de volume (3D): deitado de costas ela fica alinhada com o corpo e com o rosto para o teto (o desenho de perfil girado em 90°, usado no morrer, ficava torto aqui)
const QUADROS = 24, MS = 100;
let h = fs.readFileSync('animacao3d/sprites_gera.html', 'utf8');
const tr = (a, b) => { if (!h.includes(a)) { console.log('sprites_gera.html mudou, não achei: ' + a.slice(0, 80)); process.exit(1); } h = h.replace(a, () => b); };
tr('<script src="sprites_motor.js"></script>', '<script src="sprites_motor_deitar.js"></script>');
{ const i = h.indexOf('const ANIMS = {'), f = h.indexOf('\n', i); h = h.slice(0, i) + 'const ANIMS = { deitar: { n: ' + QUADROS + ' } };' + h.slice(f); }
tr('function tempos(nome) { const a = ANIMS[nome], n = a.n;', "function tempos(nome) { const a = ANIMS[nome], n = a.n; if (nome === 'deitar') return { t: Array.from({ length: n }, (_, i) => i / (n - 1)), ms: Array(n).fill(" + MS + '), loop: false };');
// a âncora muda com a direção (o motor centraliza o movimento no quadro)
tr('anchor: [E.PIX - x0, E.PIY - y0],', 'anchor: [E.PIX - x0, E.PIY - y0], ancoras: DIRS.map(d => { const c = E.centro(ANGD[d]); return [E.PIX - x0 - c[0], E.PIY - y0 - c[1]]; }), cortado: [1, 7].some(r => a.q[r].some(px => { for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if ((x === 0 || y === 0 || x === FW - 1 || y === FH - 1) && px[(y * FW + x) * 4 + 3]) return true; return false; })),');
fs.writeFileSync('animacao3d/gera_deitar.html', h);
const saida = execFileSync('node', ['cdpshot.mjs', pathToFileURL('animacao3d/gera_deitar.html').href, 'sp_deitar.png', '3', '800', '300', "new Promise(r => { const f = () => window.PRONTO ? r(window.RESULT) : setTimeout(f, 200); f(); })"], { maxBuffer: 1 << 28, timeout: 180000 }).toString();
const m = saida.match(/^pre: (".*")\r?$/m); if (!m) { console.log('sem resultado:\n' + saida.slice(0, 600)); process.exit(1); }
const A = JSON.parse(JSON.parse(m[1])).anims.deitar, png = A.sheet; delete A.sheet;
fs.writeFileSync('animacao3d/sprites/deitar.png', Buffer.from(png.split(',')[1], 'base64'));
fs.writeFileSync('mundo_mapa_deitar_folha.js', '// GERADO por faz_deitar.mjs: folha "deitar na cama" (colunas = quadros, linhas = direções S, SE, E, NE, N, NW, W, SW). NÃO editar à mão.\nconst FOLHA_DEITAR = ' + JSON.stringify(Object.assign(A, { src: png })) + ';\n');
console.log('deitar: ' + A.frames + ' quadros, célula ' + A.cell.join('x') + (A.cortado ? '  ATENÇÃO: o desenho encosta na borda do quadro (direções usadas)' : ''));
