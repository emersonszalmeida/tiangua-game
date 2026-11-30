// carro_teste.js: as teclas escolhem a direção NA TELA (W cima, S baixo, A esquerda, D direita, diagonais), como o personagem; Espaço freia. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('const NOMES_DIR')) { console.log('já aplicado'); process.exit(0); }
const i0 = s.indexOf("  function dirige(dt) {"), i1 = s.indexOf("    const a = ANG[c.dir]");
if (i0 < 0 || i1 < 0) throw new Error('bloco não achado');
s = s.slice(0, i0) + `  const NOMES_DIR = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];   // na ordem das linhas das folhas
  function dirige(dt) {
    const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), agora = performance.now();
    if (dx || dy) {
      const nome = dy < 0 ? (dx < 0 ? 'NW' : dx > 0 ? 'NE' : 'N') : dy > 0 ? (dx < 0 ? 'SW' : dx > 0 ? 'SE' : 'S') : dx < 0 ? 'W' : 'E', atual = NOMES_DIR[c.dir];
      if (nome.length === 2) c.diagEm = agora;
      if (!(nome.length === 1 && atual.length === 2 && atual.includes(nome) && agora - c.diagEm < 150)) {   // soltar uma das duas teclas da diagonal quase junto não vira o carro (igual ao personagem)
        const novo = NOMES_DIR.indexOf(nome); if (novo !== c.dir) { const dif = Math.abs((novo - c.dir + 12) % 8 - 4); const volta = 4 - dif; c.v *= volta >= 3 ? .35 : volta >= 2 ? .6 : .85; c.dir = novo; c.rumo = ANG[novo]; }   // vira na hora; quanto mais fechada a curva, mais perde velocidade
      }
      c.v = Math.min(VMAX, c.v + ACEL_M * dt);
    } else c.v = Math.max(0, c.v - (keys.Space ? FREIO : ATRITO) * dt);
    if (keys.Space) c.v = Math.max(0, c.v - FREIO * dt);
` + s.slice(i1);
s = s.replace("// Dentro do carro: W/S (ou setas) acelera e freia/ré, A/D vira. E com o carro quase parado = descer.", "// Dentro do carro: as teclas escolhem a direção NA TELA (W cima, S baixo, A esquerda, D direita, e diagonais), como o personagem; o carro vira na hora e acelera enquanto segura; Espaço freia; E com o carro quase parado = descer.");
s = s.replace("const c = { giroAnt: 0,", "const c = { diagEm: 0, giroAnt: 0,");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
