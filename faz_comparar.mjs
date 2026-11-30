// Gera animacao3d/comparar_estilos.html: o boneco de formas simples e 3 versões do corpo realista, lado a lado, sobre um pedaço do cenário do jogo.
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const modeloB = { geral: { altura: 65, cabeca: 1.25, engrossa: 1.2, roupa: true, meshy: false, cabelo: false, barba: false, flat: false }, cores: {}, partes: {} };
const bruto = ['animacao3d/boneco.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/andar.js'].map(L).join('\n');
const brutoE = ['animacao3d/boneco_orig.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/andar.js'].map(L).join('\n');
const drvN = nome => `
function resetaOssos(){ for (const s of [-1,1]) for (const n of ['ombro','cotovelo','quad','joelho','tornozelo']) lados[s][n].quaternion.identity(); quadril.quaternion.identity(); tronco.quaternion.identity(); pescoco.quaternion.identity(); }
function pousa(){ quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new THREE.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
{ const d = 6, EL = Math.atan(.5); cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const o = new THREE.Vector3(0,0,0).project(cam);
window.${nome} = { FW, FH, PIX: (o.x+1)/2*FW, PIY: (1-o.y)/2*FH, desenha(ang, f){ resetaOssos(); quadril.position.y = H0; for (const s of [-1,1]) { lados[s].cotovelo.rotation.x = -.35; } poseMixamo(MIXAMO_ANDAR, f); if (typeof ajustaBracos === "function") ajustaBracos(); pousa(); raiz.rotation.y = ang*Math.PI/180; return pixelArt(); }, n: MIXAMO_ANDAR.frames.length, fps: MIXAMO_ANDAR.fps };
`;
fs.writeFileSync('animacao3d/comparar_b.js', '// GERADO por faz_comparar.mjs\n(function(){\nconst MODELO_BONECO = ' + JSON.stringify(modeloB) + ';\n' + bruto + '\n' + drvN('B') + '\n})();\n');
fs.writeFileSync('animacao3d/comparar_e.js', '// GERADO por faz_comparar.mjs\n(function(){\nconst MODELO_BONECO = {};\n' + brutoE + '\n' + drvN('E') + '\n})();\n');
fs.writeFileSync('animacao3d/comparar_estilos.html', `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comparar estilos</title>
<style>body{margin:0;background:#1d1a17;color:#ddd;font:14px system-ui}#top{padding:10px 14px}button{background:#3a342d;color:#ddd;border:1px solid #5a5148;border-radius:5px;padding:5px 10px;margin:0 2px;cursor:pointer}button.on{background:#c98a2b;color:#111}
#row{display:flex;gap:14px;padding:8px 14px;flex-wrap:wrap}.card{background:#2a2622;border:1px solid #4a423a;border-radius:8px;padding:8px;width:auto}.card h3{margin:0 0 2px;font-size:15px}.card p{margin:0 0 6px;color:#aaa;font-size:12px;min-height:32px}canvas{image-rendering:pixelated;display:block;background:#333}</style></head><body>
<div id="top"><b>Comparar estilos</b> — todos andando, ampliados 4×. Direção: <span id="dirs"></span> <label style="margin-left:12px"><input type="checkbox" id="mov" checked> animar</label></div>
<div id="row"></div>
<script src="three.min.js"></script><script src="comparar_b.js"></script><script src="comparar_e.js"></script><script src="corpo/ch36.js"></script><script src="corpo/clipe_andar.js"></script><script src="corpo3d.js"></script><script src="../sprites7.js"></script>
<script>
const fundo = new Image(); fundo.src = '../fundo_jogo.png';
const Z = 4, CW = 100, CH = 140, EL = Math.atan(.5), T = THREE;
const IMITA = { pele: { tons: ['#b4896e', '#c19276', '#ddb8a3', '#eac2aa'], contorno: '#6e4e39', linha: '#9c7458' }, camisa: { tons: ['#4b4936', '#6e6a52', '#9c9873', '#b3af8a'], contorno: '#4b4936', linha: '#5e5a44' }, calca: { tons: ['#1c252e', '#2a333b', '#353e47', '#4e5a66'], contorno: '#1c252e', linha: '#242d36' }, sapato: { tons: ['#211812', '#382c20', '#533127', '#68533e'], contorno: '#211812', linha: '#2a1e16' }, cabelo: { tons: ['#362826', '#4e3f3e', '#5e4e4d', '#76625f'], contorno: '#362826', linha: '#3f302e' } };
const VAR = [
  { nome: 'Seu desenho (original)', desc: 'O personagem que está no jogo hoje, como referência.', orig: true },
  { nome: 'E · Primitivas no seu molde', desc: 'Esferas e caixas com as proporções e cores do seu sprite (cabeça grande, camiseta verde, sem cabelo e sem barba, 2 tons), animado pelo Mixamo.', b: true, g: 'E' }
];
const ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 }; let dir = 'S';
const dd = document.getElementById('dirs'); for (const k of Object.keys(ANG)) { const b = document.createElement('button'); b.textContent = k; if (k === dir) b.className = 'on'; b.onclick = () => { dir = k; [...dd.children].forEach(x => x.className = x === b ? 'on' : ''); }; dd.appendChild(b); }
const row = document.getElementById('row');
const itens = VAR.map(v => {
  const card = document.createElement('div'); card.className = 'card'; card.innerHTML = '<h3>' + v.nome + '</h3><p>' + v.desc + '</p>';
  const cv = document.createElement('canvas'); cv.width = CW * Z; cv.height = CH * Z; card.appendChild(cv); row.appendChild(card);
  const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
  const tmp = document.createElement('canvas'); const tx = tmp.getContext('2d');
  let c = null, FW, FH, PIX, PIY; if (v.orig) { FW = 1; FH = 1; PIX = 0; PIY = 0; } else if (v.b) { const BB = window[v.g]; FW = BB.FW; FH = BB.FH; PIX = BB.PIX; PIY = BB.PIY; } else { c = v.mk(); FW = c.FW; FH = c.FH; c.enquadra(); const o = new T.Vector3(0, 0, 0).project(c.cam); PIX = (o.x + 1) / 2 * FW; PIY = (1 - o.y) / 2 * FH; }
  tmp.width = FW; tmp.height = FH;
  return { v, c, cx, tmp, tx, FW, FH, PIX, PIY };
});
const VIEW = { N: ['N', 0], NE: ['NW', 1], E: ['W', 1], SE: ['SW', 1], S: ['S', 0], SW: ['SW', 0], W: ['W', 0], NW: ['NW', 0] }, NOMD = { 0: 'S', 45: 'SE', 90: 'E', 135: 'NE', 180: 'N', '-135': 'NW', '-90': 'W', '-45': 'SW' }, cacheO = new Map();
function quadroO(slot, f) { const k = slot + f; if (cacheO.has(k)) return cacheO.get(k); const s = SPR7.slots[slot], c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const x = c.getContext('2d'); s.frames[f % s.frames.length].forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { x.fillStyle = SPR7.pal[r[i]]; x.fillRect(i, y, 1, 1); } }); cacheO.set(k, c); return c; }
function desenhaOrig(cx, ang, f) { const [view, flip] = VIEW[NOMD[ang]], slot = 'walk' + view, s = SPR7.slots[slot], img = quadroO(slot, f), ax = Math.round(s.cx + .5), bx = CW / 2, by = 118;
  cx.fillStyle = '#4a5a3a'; cx.fillRect(0, 0, CW * Z, CH * Z); if (fundo.complete && fundo.naturalWidth) cx.drawImage(fundo, 450, 160, CW, CH, 0, 0, CW * Z, CH * Z);
  cx.fillStyle = 'rgba(20,20,24,.30)'; for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) cx.fillRect((bx - hw) * Z, (by + dy) * Z, (hw * 2 + 1) * Z, Z);
  cx.save(); cx.translate(bx * Z, by * Z); if (flip) cx.scale(-1, 1); cx.drawImage(img, -ax * Z, -s.h * Z, s.w * Z, s.h * Z); cx.restore(); }
const t0 = performance.now();
function loop(agora) {
  const t = Math.max(0, (agora - t0) / 1000), mov = document.getElementById('mov').checked;
  for (const it of itens) {
    const { v, c, cx, tmp, tx, FW, FH, PIX, PIY } = it; let px;
    if (v.orig) { desenhaOrig(cx, ANG[dir], mov ? Math.floor(t * 11) % 8 : 0, t); continue; }
    if (v.b) { const BB = window[v.g]; px = BB.desenha(ANG[dir], mov ? (t * BB.fps * 1.3) % BB.n : 0); }
    else { c.aplica(CLIPE_ANDAR, mov ? (t * 30 * 1.2) % CLIPE_ANDAR.n : 8); c.raiz.rotation.y = ANG[dir] * Math.PI / 180; c.raiz.updateMatrixWorld(true); px = c.pixelArt(); }
    tx.putImageData(new ImageData(px, FW, FH), 0, 0);
    cx.fillStyle = '#4a5a3a'; cx.fillRect(0, 0, CW * Z, CH * Z);
    if (fundo.complete && fundo.naturalWidth) cx.drawImage(fundo, 450, 160, CW, CH, 0, 0, CW * Z, CH * Z);
    const bx = CW / 2, by = 118; cx.fillStyle = 'rgba(20,20,24,.30)';
    for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) cx.fillRect((bx - hw) * Z, (by + dy) * Z, (hw * 2 + 1) * Z, Z);
    cx.drawImage(tmp, Math.round(bx - PIX) * Z, Math.round(by - PIY) * Z, FW * Z, FH * Z);
  }
  requestAnimationFrame(loop);
}
fundo.onload = () => {}; requestAnimationFrame(loop);
</script></body></html>`);
console.log('ok');
