// carro_teste.js: 16 direções (22,5°). O carro gira passo a passo (22,5° a cada TURNO_MS) até a direção das teclas; cada passo tira um pouco de velocidade. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('TURNO_MS')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("const ANG = [0, 45, 90, 135, 180, -135, -90, -45];", "const ANG = Array.from({ length: 16 }, (_, i) => i * 22.5), TURNO_MS = 45, PERDA_PASSO = .88;   // 16 direções; tempo entre passos de giro; velocidade que sobra a cada passo");
rep("const NOMES_DIR = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];", "const NOMES_DIR = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];   // direções das teclas = linhas pares (0,2,4...) das folhas de 16");
const i0 = s.indexOf("    if (dx || dy) {\n      const nome = dy < 0"), i1 = s.indexOf("      c.v = Math.min(VMAX, c.v + ACEL_M * dt);");
if (i0 < 0 || i1 < 0) throw new Error('bloco de teclas não achado');
s = s.slice(0, i0) + `    if (dx || dy) {
      const nome = dy < 0 ? (dx < 0 ? 'NW' : dx > 0 ? 'NE' : 'N') : dy > 0 ? (dx < 0 ? 'SW' : dx > 0 ? 'SE' : 'S') : dx < 0 ? 'W' : 'E', atual = NOMES_DIR[(c.alvo || 0) / 2] || 'S';
      if (nome.length === 2) c.diagEm = agora;
      if (!(nome.length === 1 && atual.length === 2 && atual.includes(nome) && agora - c.diagEm < 150)) c.alvo = NOMES_DIR.indexOf(nome) * 2;   // soltar uma das duas teclas da diagonal quase junto não muda o alvo
      if (c.alvo === undefined) c.alvo = c.dir;
      const falta = ((c.alvo - c.dir + 24) % 16) - 8;   // -8..7: passos até o alvo (sinal = lado)
      if (falta !== 0 && agora - c.tGiro >= TURNO_MS) { c.tGiro = agora; c.dir = (c.dir + (falta > 0 ? 1 : -1) + 16) % 16; c.rumo = ANG[c.dir]; c.v *= PERDA_PASSO; }
` + s.slice(i1);
rep("if (e.code === 'KeyV' && c.estado === 'parado') c.dir = (c.dir + 1) % 8;", "if (e.code === 'KeyV' && c.estado === 'parado') c.dir = (c.dir + 2) % 16;");

rep("c.rumo = ANG[c.dir]; c.v = 0; c.ultD = now;", "c.rumo = ANG[c.dir]; c.alvo = c.dir; c.v = 0; c.ultD = now;");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
