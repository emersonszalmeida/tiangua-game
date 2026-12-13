'use strict';
/* Mapa novo de Tiangua (Fase 1) - pagina separada, nao altera o jogo atual.
   Motor isometrico simples em canvas + grade de colisao testavel em Node. */

const W = 100, H = 76;
const SPAWN = { x: 45.5, y: 35.5 };

const AREAS = [
  { name: 'Açude Jaburu', x: 77, y: 51, w: 23, h: 25 },
  { name: 'Pista Rural', x: 2, y: 55, w: 23, h: 16 },
  { name: 'Distrito Rural', x: 23, y: 2, w: 17, h: 15 },
  { name: 'Distrito Industrial · BR-222', x: 62, y: 6, w: 38, h: 21 },
  { name: 'Centro', x: 37, y: 27, w: 26, h: 20 },
  { name: 'Santo Antônio', x: 21, y: 42, w: 18, h: 20 },
  { name: 'Frecheiras', x: 61, y: 42, w: 19, h: 19 },
  { name: 'Serra da Ibiapaba', x: 0, y: 0, w: 23, h: 44 },
  { name: 'Zona Rural', x: 0, y: 0, w: W, h: H },
];

const POINTS = [
  { name: 'Igreja Matriz', x: 45, y: 32.4, area: 'Centro' },
  { name: 'Praça da Matriz', x: 45.5, y: 35.5, area: 'Centro' },
  { name: 'Mercado Público', x: 53.5, y: 32.4, area: 'Centro' },
  { name: 'Galeria Comercial', x: 58.5, y: 32.4, area: 'Centro' },
  { name: 'Calçadão', x: 49.5, y: 37.5, area: 'Centro' },
  { name: 'Hospital', x: 40.5, y: 39.4, area: 'Centro' },
  { name: 'Faculdade', x: 53.5, y: 39.4, area: 'Centro' },
  { name: 'Rodoviária', x: 53.5, y: 45.4, area: 'Centro' },
  { name: 'Casa de Shows Serra Alta', x: 44.5, y: 45.4, area: 'Centro' },
  { name: 'Casa da Tia de Valéria', x: 30.5, y: 52.6, area: 'Santo Antônio' },
  { name: 'Casa de Heitor', x: 68.5, y: 52.6, area: 'Frecheiras' },
  { name: 'Galpão de Seu Nestor', x: 91, y: 22.6, area: 'Distrito Industrial · BR-222' },
  { name: 'Terminal de Cargas', x: 87.5, y: 15.6, area: 'Distrito Industrial · BR-222' },
  { name: 'Pátio de Veículos', x: 74.5, y: 22.6, area: 'Distrito Industrial · BR-222' },
  { name: 'Oficina de Jonas', x: 66.5, y: 22.6, area: 'Distrito Industrial · BR-222' },
  { name: 'Píer do Jaburu', x: 85.5, y: 62.5, area: 'Açude Jaburu' },
  { name: 'Balneário do Jaburu', x: 79, y: 59.6, area: 'Açude Jaburu' },
  { name: 'Mirante da Serra', x: 8.5, y: 11.5, area: 'Serra da Ibiapaba' },
  { name: 'Cachoeira', x: 6.5, y: 19.5, area: 'Serra da Ibiapaba' },
  { name: 'Acampamento da Serra', x: 16.5, y: 29.5, area: 'Serra da Ibiapaba' },
  { name: 'Distrito Rural (esconderijo)', x: 30.5, y: 10.6, area: 'Distrito Rural' },
  { name: 'Pista de Pouso Rural', x: 12.5, y: 63.5, area: 'Pista Rural' },
];

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function buildMap() {
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      let t = 'grass';
      if (x < 23 && y < 44) t = 'forest';
      else if (y < 17 && x >= 23 && x < 62) t = (x + y) % 7 < 3 ? 'field' : 'grass';
      else if (y >= 62 && x >= 25 && x < 62) t = (x - y) % 8 < 3 ? 'field' : 'grass';
      if (x >= 37 && x < 63 && y >= 27 && y < 47) t = 'pavement';
      if (x >= 21 && x < 39 && y >= 42 && y < 62) t = 'grass';
      if (x >= 61 && x < 80 && y >= 42 && y < 61) t = 'grass';
      if (x >= 62 && y >= 6 && y < 27) t = 'concrete';
      row.push(t);
    }
    tiles.push(row);
  }
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y][x] = t; };
  const rect = (x, y, w, h, t) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t); };

  // Acude Jaburu (agua) + cachoeira na serra
  for (let y = 51; y < H; y++) for (let x = 77; x < W; x++) {
    const dx = (x - 91) / 13, dy = (y - 64) / 12;
    if (dx * dx + dy * dy < 1.25 && x > 79) set(x, y, 'water');
  }
  rect(82, 52, 18, 24, 'water');
  rect(3, 16, 3, 7, 'water');

  // Estradas e ruas
  rect(0, 24, W, 2, 'asphalt');                 // BR-222 cortando o mapa
  rect(49, 12, 2, 52, 'asphalt');               // avenida principal norte-sul
  rect(42, 27, 1, 20, 'asphalt'); rect(56, 27, 1, 20, 'asphalt');
  rect(37, 32, 26, 1, 'asphalt'); rect(37, 40, 26, 1, 'asphalt'); rect(37, 46, 26, 1, 'asphalt');
  rect(49, 33, 2, 13, 'walkway');               // calcadao
  rect(43, 33, 6, 6, 'plaza');                  // praca da Matriz
  rect(28, 42, 1, 20, 'asphalt'); rect(34, 42, 1, 20, 'asphalt');
  rect(21, 48, 18, 1, 'asphalt'); rect(21, 54, 18, 1, 'asphalt'); rect(21, 60, 18, 1, 'asphalt');
  rect(66, 42, 1, 19, 'asphalt'); rect(73, 42, 1, 19, 'asphalt');
  rect(61, 48, 19, 1, 'asphalt'); rect(61, 54, 19, 1, 'asphalt'); rect(61, 60, 19, 1, 'asphalt');
  rect(62, 16, 38, 1, 'asphalt');               // rua do distrito industrial
  rect(70, 7, 1, 18, 'asphalt'); rect(82, 7, 1, 18, 'asphalt'); rect(95, 7, 1, 18, 'asphalt');
  rect(76, 42, 2, 21, 'asphalt');               // estrada do Jaburu
  rect(61, 62, 22, 1, 'asphalt');
  rect(80, 62, 8, 1, 'pier');                   // pier sobre a agua
  rect(23, 12, 39, 1, 'dirt');                  // estradas de terra da zona rural
  rect(30, 3, 1, 22, 'dirt'); rect(58, 12, 1, 15, 'dirt');
  rect(21, 36, 17, 1, 'dirt');                  // trilha centro -> serra
  rect(14, 10, 1, 27, 'dirt'); rect(8, 10, 7, 1, 'dirt');
  rect(14, 29, 8, 1, 'dirt');                   // trilha do acampamento
  rect(6, 19, 9, 1, 'dirt');                    // trilha da cachoeira
  rect(6, 8, 6, 4, 'plaza');                    // mirante
  rect(15, 27, 4, 4, 'dirt');                   // acampamento da serra
  rect(10, 63, 21, 1, 'dirt'); rect(28, 54, 1, 10, 'dirt');
  rect(4, 60, 19, 3, 'runway');                 // pista de pouso rural
  rect(72, 18, 7, 4, 'concrete');               // patio de veiculos

  const buildings = [];
  const B = (name, x, y, w, h, height, wall, roof) => {
    buildings.push({ name, x, y, w, h, height, wall, roof });
    rect(x, y, w, h, 'building');
  };
  // Centro
  B('Igreja Matriz', 43, 28, 5, 4, 74, '#f3ead8', '#9a4a3a');
  B('Mercado Público', 51, 28, 5, 4, 40, '#e8d9b0', '#7a6a4a');
  B('Galeria Comercial', 57, 28, 5, 4, 52, '#cfd8dc', '#546e7a');
  B('Hospital', 38, 34, 4, 5, 58, '#f5f5f5', '#4a7a8a');
  B('Faculdade', 51, 34, 5, 5, 56, '#e3d5c0', '#6a5a8a');
  B('Comércio', 57, 34, 5, 5, 44, '#e8c9a0', '#8a5a3a');
  B('Casa de Shows Serra Alta', 43, 41, 5, 5, 46, '#5a4a6a', '#3a2f4a');
  B('Rodoviária', 51, 41, 5, 5, 42, '#d8cfc0', '#7a4a3a');
  B('Lojas', 57, 41, 5, 5, 40, '#e0b8a0', '#8a6a4a');
  B('Loja de Caça e Pesca', 38, 41, 4, 5, 38, '#c9d1b8', '#5a6a4a');
  // Distrito industrial
  B('Galpão Logístico', 63, 9, 6, 6, 44, '#b8c0c8', '#5a6a7a');
  B('Galpão Logístico', 71, 9, 6, 6, 44, '#c8b8a8', '#6a5a4a');
  B('Terminal de Cargas', 83, 9, 9, 6, 50, '#aebac4', '#46586a');
  B('Oficina de Jonas', 63, 18, 6, 4, 36, '#d0b898', '#7a5a3a');
  B('Galpão de Seu Nestor', 86, 18, 9, 4, 48, '#b0b8c0', '#8a3a2f');
  B('Balneário do Jaburu', 78, 56, 4, 3, 34, '#e8ddc8', '#4a7a6a');
  B('Hangar', 4, 56, 5, 3, 36, '#b8b0a0', '#5f5a4a');

  // Casas dos bairros, distrito rural e sitios
  const house = (name, x, y, special) => B(name, x, y, 2, 2, special ? 40 : 32,
    special ? '#f0d9a8' : ['#ecdcc0', '#e3cdb4', '#d9e2d0', '#e8d3c3'][Math.floor(hash(x, y) * 4)],
    special ? '#a04a32' : ['#8a5a40', '#7a4a38', '#96684a'][Math.floor(hash(y, x) * 3)]);
  for (let y = 43; y < 60; y += 3) for (let x = 22; x < 38; x += 3) {
    if ([tiles[y][x], tiles[y + 1][x], tiles[y][x + 1], tiles[y + 1][x + 1]].some(t => t === 'asphalt' || t === 'building')) continue;
    if (hash(x, y) < 0.72) house('Casa', x, y, false);
  }
  for (let y = 43; y < 60; y += 3) for (let x = 62; x < 79; x += 3) {
    if ([tiles[y][x], tiles[y + 1][x], tiles[y][x + 1], tiles[y + 1][x + 1]].some(t => t === 'asphalt' || t === 'building')) continue;
    if (hash(x + 9, y) < 0.72) house('Casa', x, y, false);
  }
  house('Casa da Tia de Valéria', 29, 50, true);
  house('Casa de Heitor', 67, 50, true);
  for (let y = 4; y < 15; y += 3) for (let x = 24; x < 39; x += 3) {
    if ([tiles[y][x], tiles[y + 1][x], tiles[y][x + 1], tiles[y + 1][x + 1]].some(t => t === 'dirt' || t === 'building')) continue;
    if (hash(x, y + 4) < 0.62) house('Casa do Distrito Rural', x, y, false);
  }
  house('Esconderijo (distrito rural)', 29, 8, true);
  [[40, 6], [45, 15], [52, 5], [55, 18], [35, 66], [44, 68], [53, 65], [26, 68], [64, 34], [33, 20]].forEach(([x, y]) => house('Sítio', x, y, false));

  // Arvores (solidas), fora de ruas/predios/pontos
  const trees = [];
  const nearPoint = (x, y) => POINTS.some(p => Math.abs(p.x - x) < 1.6 && Math.abs(p.y - y) < 1.6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = tiles[y][x];
    if (t !== 'forest' && t !== 'grass' && t !== 'field') continue;
    const density = t === 'forest' ? 0.42 : (y < 17 || y > 60 ? 0.05 : 0.025);
    if (hash(x * 3 + 1, y * 5 + 2) < density && !nearPoint(x, y) &&
        Math.hypot(x - SPAWN.x, y - SPAWN.y) > 2.5) {
      tiles[y][x] = 'tree';
      trees.push({ x, y, s: 0.8 + hash(x, y * 7) * 0.55 });
    }
  }
  return { tiles, buildings, trees };
}

const MAP = buildMap();

function tileAt(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return 'void';
  return MAP.tiles[iy][ix];
}
function walkable(x, y) {
  const t = tileAt(x, y);
  return t !== 'void' && t !== 'water' && t !== 'building' && t !== 'tree';
}
function areaAt(x, y) {
  for (const a of AREAS) if (x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h) return a.name;
  return 'Zona Rural';
}
function nearestWalkable(x, y, maxR) {
  if (walkable(x, y)) return { x, y };
  for (let r = 1; r <= (maxR || 4); r++) {
    let best = null, bd = 1e9;
    for (let j = Math.floor(y) - r; j <= Math.floor(y) + r; j++)
      for (let i = Math.floor(x) - r; i <= Math.floor(x) + r; i++) {
        if (!walkable(i + 0.5, j + 0.5)) continue;
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
        if (d < bd) { bd = d; best = { x: i + 0.5, y: j + 0.5 }; }
      }
    if (best) return best;
  }
  return null;
}
/* BFS na grade de colisao: caminho do clique, contornando obstaculos.
   Se o ponto clicado for solido ou isolado (ex.: clareira fechada na mata),
   tenta os pontos livres mais proximos ate achar um alcancavel. */
function findPath(sx, sy, tx, ty) {
  const start = nearestWalkable(sx, sy, 3);
  if (!start) return null;
  const candidates = [];
  for (let j = Math.floor(ty) - 10; j <= Math.floor(ty) + 10; j++)
    for (let i = Math.floor(tx) - 10; i <= Math.floor(tx) + 10; i++) {
      if (!walkable(i + 0.5, j + 0.5)) continue;
      candidates.push({ x: i + 0.5, y: j + 0.5, d: Math.hypot(i + 0.5 - tx, j + 0.5 - ty) });
    }
  if (walkable(tx, ty)) candidates.unshift({ x: tx, y: ty, d: 0 });
  candidates.sort((a, b) => a.d - b.d);
  for (const dest of candidates.slice(0, 80)) {
    const path = bfsPath(start, dest);
    if (path) return path;
  }
  return null;
}
function bfsPath(start, dest) {
  const si = Math.floor(start.x), sj = Math.floor(start.y);
  const ti = Math.floor(dest.x), tj = Math.floor(dest.y);
  const prev = new Int32Array(W * H).fill(-2);
  const queue = [sj * W + si];
  prev[sj * W + si] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % W, cy = (cur / W) | 0;
    if (cx === ti && cy === tj) break;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (prev[ny * W + nx] !== -2 || !walkable(nx + 0.5, ny + 0.5)) continue;
      if (dx && dy && (!walkable(cx + dx + 0.5, cy + 0.5) || !walkable(cx + 0.5, cy + dy + 0.5))) continue;
      prev[ny * W + nx] = cur;
      queue.push(ny * W + nx);
    }
  }
  if (prev[tj * W + ti] === -2) return null;
  const path = [];
  let cur = tj * W + ti;
  while (cur !== -1) { path.push({ x: (cur % W) + 0.5, y: ((cur / W) | 0) + 0.5 }); cur = prev[cur]; }
  path.reverse();
  path.push({ x: dest.x, y: dest.y });
  const smooth = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = smooth[smooth.length - 1], b = path[i], c = path[i + 1];
    if (Math.sign(b.x - a.x) !== Math.sign(c.x - b.x) || Math.sign(b.y - a.y) !== Math.sign(c.y - b.y)) smooth.push(b);
  }
  smooth.push(path[path.length - 1]);
  return smooth;
}

/* Conversao isometrica (tileW x tileH = 64x32 no zoom 1). */
function worldToScreen(x, y, cam, zoom) {
  return {
    x: ((x - y) - (cam.x - cam.y)) * 32 * zoom,
    y: ((x + y) - (cam.x + cam.y)) * 16 * zoom,
  };
}
function screenToWorld(sx, sy, cam, zoom) {
  const a = sx / (32 * zoom) + (cam.x - cam.y);
  const b = sy / (16 * zoom) + (cam.x + cam.y);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { W, H, SPAWN, AREAS, POINTS, MAP, tileAt, walkable, areaAt, nearestWalkable, findPath, worldToScreen, screenToWorld };
}

/* ---------------- navegador ---------------- */
if (typeof document !== 'undefined') {
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  const mini = document.getElementById('mini');
  const mctx = mini.getContext('2d');
  const areaEl = document.getElementById('area');
  const player = { x: SPAWN.x, y: SPAWN.y, dir: 1, moving: false, t: 0 };
  const cam = { x: SPAWN.x, y: SPAWN.y };
  let zoom = 1, vw = 0, vh = 0, dpr = 1;
  let path = null, marker = null, currentArea = '';
  const keys = {};
  const joy = { active: false, dx: 0, dy: 0 };

  const COLORS = {
    grass: ['#69a84f', '#63a149', '#71b356'], forest: ['#4d7d3c', '#47753a', '#548644'],
    field: ['#b7a35c', '#ac9854', '#c2ad66'], pavement: ['#b9b3a6', '#b0aa9d', '#c2bcb0'],
    plaza: ['#d8c9a8', '#d0c09c', '#e0d2b2'], asphalt: ['#4c4f55', '#484b51', '#52555c'],
    walkway: ['#c9b896', '#c2b08c', '#d2c09e'],
    dirt: ['#a07a4e', '#987248', '#aa8456'], concrete: ['#a9a9a2', '#a2a29b', '#b1b1aa'],
    water: ['#2e7fa8', '#2a77a0', '#3388b2'], pier: ['#9a7648', '#92703f', '#a37f50'],
    runway: ['#55585e', '#51545a', '#5a5d63'], building: ['#8f8a80', '#8f8a80', '#8f8a80'],
    tree: ['#4d7d3c', '#47753a', '#548644'],
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = vw * dpr; cv.height = vh * dpr;
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 60));
  resize();

  window.addEventListener('keydown', e => { keys[e.code] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.55, Math.min(1.9, zoom * (e.deltaY < 0 ? 1.12 : 0.89))); }, { passive: false });
  document.getElementById('zin').addEventListener('click', () => { zoom = Math.min(1.9, zoom * 1.2); });
  document.getElementById('zout').addEventListener('click', () => { zoom = Math.max(0.55, zoom / 1.2); });

  function setDestination(clientX, clientY) {
    const w = screenToWorld(clientX - vw / 2, clientY - vh / 2, cam, zoom);
    const p = findPath(player.x, player.y, w.x, w.y);
    if (p && p.length > 1) { path = p.slice(1); marker = p[p.length - 1]; }
  }
  let downAt = null;
  cv.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', e => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    if (moved < 12 && performance.now() - downAt.t < 600) setDestination(e.clientX, e.clientY);
    downAt = null;
  });

  const joyEl = document.getElementById('joy');
  const knob = document.getElementById('knob');
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    joy.dx = dx; joy.dy = dy;
    knob.style.transform = 'translate(' + dx * 34 + 'px,' + dy * 34 + 'px)';
  }
  joyEl.addEventListener('pointerdown', e => { joy.active = true; joyEl.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', e => { if (joy.active) joyMove(e); });
  const joyEnd = () => { joy.active = false; joy.dx = joy.dy = 0; knob.style.transform = ''; };
  joyEl.addEventListener('pointerup', joyEnd);
  joyEl.addEventListener('pointercancel', joyEnd);

  function canStand(x, y) {
    const r = 0.27;
    return walkable(x - r, y - r) && walkable(x + r, y - r) && walkable(x - r, y + r) && walkable(x + r, y + r);
  }
  function move(dx, dy, dt, speed) {
    const m = Math.hypot(dx, dy);
    if (!m) { player.moving = false; return; }
    dx /= m; dy /= m;
    const step = speed * dt;
    const nx = player.x + dx * step, ny = player.y + dy * step;
    if (canStand(nx, ny)) { player.x = nx; player.y = ny; }
    else if (canStand(nx, player.y)) player.x = nx;
    else if (canStand(player.x, ny)) player.y = ny;
    if (Math.abs(dx - dy) > 0.05) player.dir = (dx - dy) > 0 ? 1 : -1;
    player.moving = true;
    player.t += dt * (speed > 5 ? 13 : 9);
  }

  function update(dt) {
    let sx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let sy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (joy.active && Math.hypot(joy.dx, joy.dy) > 0.22) { sx = joy.dx; sy = joy.dy; }
    const run = keys.ShiftLeft || keys.ShiftRight;
    if (sx || sy) {
      path = null; marker = null;
      // tela -> mundo: direita da tela = (+x,-y); baixo da tela = (+x,+y)
      move(sx + sy, sy - sx, dt, run ? 6.4 : 4.1);
    } else if (path && path.length) {
      const target = path[0];
      const dx = target.x - player.x, dy = target.y - player.y;
      if (Math.hypot(dx, dy) < 0.14) { path.shift(); if (!path.length) { path = null; marker = null; player.moving = false; } }
      else move(dx, dy, dt, run ? 6.4 : 4.1);
    } else player.moving = false;
    cam.x += (player.x - cam.x) * Math.min(1, dt * 7);
    cam.y += (player.y - cam.y) * Math.min(1, dt * 7);
    const a = areaAt(player.x, player.y);
    if (a !== currentArea) {
      currentArea = a;
      areaEl.textContent = a;
      areaEl.classList.remove('show'); void areaEl.offsetWidth; areaEl.classList.add('show');
    }
  }

  function diamond(cx, cy, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2); ctx.lineTo(cx + w / 2, cy); ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
  }
  function drawBuilding(b) {
    const tw = 64 * zoom, th = 32 * zoom, bh = b.height * zoom;
    const corners = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]
      .map(([x, y]) => { const s = worldToScreen(x, y, cam, zoom); return [s.x + vw / 2, s.y + vh / 2]; });
    const top = corners.map(([x, y]) => [x, y - bh]);
    const face = (pts, color) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
    face([corners[3], corners[2], top[2], top[3]], shade(b.wall, -28));
    face([corners[1], corners[2], top[2], top[1]], shade(b.wall, -52));
    face(top, b.roof);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke();
    // janelas simples na face da frente
    ctx.fillStyle = 'rgba(40,60,80,.75)';
    const n = Math.max(1, Math.floor(b.w));
    for (let i = 0; i < n; i++) {
      const fx = corners[3][0] + (corners[2][0] - corners[3][0]) * (i + 0.5) / n;
      const fy = corners[3][1] + (corners[2][1] - corners[3][1]) * (i + 0.5) / n;
      ctx.fillRect(fx - 3 * zoom, fy - bh * 0.62, 6 * zoom, 8 * zoom);
    }
    if (b.name === 'Igreja Matriz') {
      const s = worldToScreen(b.x + b.w / 2, b.y + 0.6, cam, zoom);
      const tx = s.x + vw / 2, ty = s.y + vh / 2 - bh;
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(tx - 9 * zoom, ty - 34 * zoom, 18 * zoom, 36 * zoom);
      ctx.fillStyle = '#9a4a3a';
      ctx.beginPath(); ctx.moveTo(tx - 12 * zoom, ty - 34 * zoom); ctx.lineTo(tx, ty - 52 * zoom); ctx.lineTo(tx + 12 * zoom, ty - 34 * zoom); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, 2.4 * zoom);
      ctx.beginPath();
      ctx.moveTo(tx, ty - 66 * zoom); ctx.lineTo(tx, ty - 50 * zoom);
      ctx.moveTo(tx - 6 * zoom, ty - 60 * zoom); ctx.lineTo(tx + 6 * zoom, ty - 60 * zoom);
      ctx.stroke();
    }
    void tw; void th;
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function drawTree(t) {
    const s = worldToScreen(t.x + 0.5, t.y + 0.5, cam, zoom);
    const x = s.x + vw / 2, y = s.y + vh / 2, k = zoom * t.s;
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(x, y, 15 * k, 6 * k, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 2.5 * k, y - 18 * k, 5 * k, 18 * k);
    ctx.fillStyle = '#2f6630';
    ctx.beginPath(); ctx.arc(x, y - 34 * k, 19 * k, 0, 7); ctx.fill();
    ctx.fillStyle = '#3c7d3a';
    ctx.beginPath(); ctx.arc(x - 9 * k, y - 25 * k, 13 * k, 0, 7); ctx.arc(x + 10 * k, y - 26 * k, 12 * k, 0, 7); ctx.fill();
    ctx.fillStyle = '#57a047';
    ctx.beginPath(); ctx.arc(x - 4 * k, y - 40 * k, 9 * k, 0, 7); ctx.fill();
  }
  function drawPlayer(now) {
    const s = worldToScreen(player.x, player.y, cam, zoom);
    const x = s.x + vw / 2, y = s.y + vh / 2, k = zoom;
    const bob = player.moving ? Math.abs(Math.sin(player.t)) * 3.2 * k : 0;
    const swing = player.moving ? Math.sin(player.t) * 6 * k : 0;
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(x, y, 13 * k, 5.5 * k, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2e3a5c'; ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - 20 * k - bob); ctx.lineTo(x - 5 * k + swing * 0.6, y - 2 * k);
    ctx.moveTo(x, y - 20 * k - bob); ctx.lineTo(x + 5 * k - swing * 0.6, y - 2 * k);
    ctx.stroke();
    ctx.fillStyle = '#c94f3d';
    ctx.fillRect(x - 8 * k, y - 40 * k - bob, 16 * k, 22 * k);
    ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 5 * k;
    ctx.beginPath();
    ctx.moveTo(x - 8 * k, y - 36 * k - bob); ctx.lineTo(x - 13 * k - swing * 0.5, y - 20 * k - bob);
    ctx.moveTo(x + 8 * k, y - 36 * k - bob); ctx.lineTo(x + 13 * k + swing * 0.5, y - 20 * k - bob);
    ctx.stroke();
    ctx.fillStyle = '#c98a5e';
    ctx.beginPath(); ctx.arc(x, y - 48 * k - bob, 8.5 * k, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b2119';
    ctx.beginPath(); ctx.arc(x, y - 52 * k - bob, 8.5 * k, Math.PI, 0); ctx.fill();
    ctx.fillRect(x + (player.dir > 0 ? 2 : -10) * k, y - 54 * k - bob, 8 * k, 3 * k);
    void now;
  }

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#3d6b35'; ctx.fillRect(0, 0, vw, vh);
    const tw = 64 * zoom, th = 32 * zoom;
    const range = Math.ceil(Math.max(vw / tw, vh / th)) + 8;
    const cx0 = Math.max(0, Math.floor(cam.x - range)), cx1 = Math.min(W - 1, Math.ceil(cam.x + range));
    const cy0 = Math.max(0, Math.floor(cam.y - range)), cy1 = Math.min(H - 1, Math.ceil(cam.y + range));
    for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) {
      const t = MAP.tiles[y][x];
      const s = worldToScreen(x + 0.5, y + 0.5, cam, zoom);
      const sx = s.x + vw / 2, sy = s.y + vh / 2;
      if (sx < -tw || sx > vw + tw || sy < -th * 3 || sy > vh + th) continue;
      const cols = COLORS[t] || COLORS.grass;
      ctx.fillStyle = cols[Math.floor(hash(x, y) * 3) % 3];
      diamond(sx, sy, tw + 1.5, th + 1.5); ctx.fill();
      if (t === 'water') {
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, zoom);
        const off = Math.sin(now / 700 + x * 1.3 + y) * 5 * zoom;
        ctx.beginPath(); ctx.moveTo(sx - 12 * zoom + off, sy); ctx.lineTo(sx + 2 * zoom + off, sy); ctx.stroke();
      } else if (t === 'asphalt' && (x + y) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,220,120,.55)';
        ctx.fillRect(sx - 4 * zoom, sy - 1 * zoom, 8 * zoom, 2 * zoom);
      } else if (t === 'runway' && x % 3 === 0 && y === 61) {
        ctx.fillStyle = '#f2f2f2'; ctx.fillRect(sx - 7 * zoom, sy - 1.5 * zoom, 14 * zoom, 3 * zoom);
      } else if (t === 'field') {
        ctx.strokeStyle = 'rgba(90,70,30,.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx - tw / 4, sy + th / 8); ctx.lineTo(sx + tw / 4, sy - th / 8); ctx.stroke();
      }
    }
    if (marker) {
      const s = worldToScreen(marker.x, marker.y, cam, zoom);
      const pulse = 1 + Math.sin(now / 180) * 0.18;
      ctx.strokeStyle = '#ffd83d'; ctx.lineWidth = Math.max(2, 3 * zoom);
      ctx.beginPath(); ctx.ellipse(s.x + vw / 2, s.y + vh / 2, 17 * zoom * pulse, 8.5 * zoom * pulse, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd83d';
      ctx.beginPath(); ctx.arc(s.x + vw / 2, s.y + vh / 2, 3 * zoom, 0, 7); ctx.fill();
    }
    const objects = [];
    for (const b of MAP.buildings) {
      if (b.x + b.w < cx0 - 4 || b.x > cx1 + 4 || b.y + b.h < cy0 - 4 || b.y > cy1 + 4) continue;
      objects.push({ depth: b.x + b.w + b.y + b.h, draw: () => drawBuilding(b) });
    }
    for (const t of MAP.trees) {
      if (t.x < cx0 || t.x > cx1 || t.y < cy0 || t.y > cy1) continue;
      objects.push({ depth: t.x + t.y + 1, draw: () => drawTree(t) });
    }
    objects.push({ depth: player.x + player.y + 0.01, draw: () => drawPlayer(now) });
    objects.sort((a, b) => a.depth - b.depth).forEach(o => o.draw());

    // rotulos dos pontos importantes
    ctx.font = '600 ' + Math.max(10, 11.5 * zoom) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const p of POINTS) {
      if (Math.hypot(p.x - player.x, p.y - player.y) > 26) continue;
      const s = worldToScreen(p.x, p.y, cam, zoom);
      const x = s.x + vw / 2, y = s.y + vh / 2 - 14 * zoom;
      if (x < -80 || x > vw + 80 || y < 0 || y > vh) continue;
      const wText = ctx.measureText(p.name).width + 12;
      ctx.fillStyle = 'rgba(18,24,18,.68)';
      ctx.beginPath(); ctx.roundRect(x - wText / 2, y - 11, wText, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff6d8'; ctx.fillText(p.name, x, y + 2.5);
    }
    drawMinimap();
  }

  const MINI_COLORS = { grass: '#69a84f', forest: '#3f6d34', tree: '#35602e', field: '#b7a35c', pavement: '#b9b3a6', plaza: '#d8c9a8', asphalt: '#555', walkway: '#c9b896', dirt: '#a07a4e', concrete: '#aaa', water: '#2e7fa8', pier: '#9a7648', runway: '#666', building: '#8a5a40' };
  function drawMinimap() {
    const mw = mini.width, mh = mini.height, sx = mw / W, sy = mh / H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      mctx.fillStyle = MINI_COLORS[MAP.tiles[y][x]] || '#69a84f';
      mctx.fillRect(x * sx, y * sy, sx + 0.6, sy + 0.6);
    }
    if (marker) { mctx.fillStyle = '#ffd83d'; mctx.beginPath(); mctx.arc(marker.x * sx, marker.y * sy, 3, 0, 7); mctx.fill(); }
    mctx.fillStyle = '#fff'; mctx.strokeStyle = '#c94f3d'; mctx.lineWidth = 2;
    mctx.beginPath(); mctx.arc(player.x * sx, player.y * sy, 3.6, 0, 7); mctx.fill(); mctx.stroke();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
