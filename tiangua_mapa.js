'use strict';
/* Mapa de Tiangua com a malha REAL da cidade (OpenStreetMap), pagina separada.
   Dados em tiangua_mapa_dados.js, gerados por faz_tiangua_mapa.mjs.
   Mapa: (c) OpenStreetMap contributors - https://www.openstreetmap.org/copyright
   Nao altera o jogo atual (mundo_mapa.html). */

const DATA = (typeof TIANGUA_DADOS !== 'undefined') ? TIANGUA_DADOS
  : (typeof require !== 'undefined' ? require('./tiangua_mapa_dados.js') : null);
const W = DATA.W, H = DATA.H;
const SPAWN = DATA.spawn;
const AREAS = DATA.areas;
const POINTS = DATA.points;
const STREET_LABELS = DATA.streetLabels || [];

const TILE_TYPES = { '.': 'grass', f: 'forest', c: 'field', p: 'pavement', P: 'plaza',
  a: 'asphalt', w: 'walkway', d: 'dirt', k: 'concrete', '~': 'water', i: 'pier',
  r: 'runway', B: 'building', b: 'block', t: 'tree' };
const WALLS = ['#ecdcc0', '#e3cdb4', '#d9e2d0', '#e8d3c3', '#cfd8dc', '#e8d9b0'];
const ROOFS = ['#8a5a40', '#7a4a38', '#96684a', '#6a5a4a', '#9a4a3a'];
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
const MAP = {
  tiles: DATA.tiles.map(row => [...row].map(c => TILE_TYPES[c] || 'grass')),
  buildings: DATA.buildings.map(([x, y, w, h, height, name, church, fake]) => ({
    x, y, w, h, height, name, church: !!church, fake: !!fake,
    wall: fake ? '#d8cfc0' : WALLS[Math.floor(hash(x * 7, y * 13) * WALLS.length)],
    roof: fake ? '#8a3a2f' : ROOFS[Math.floor(hash(x * 11, y * 5) * ROOFS.length)],
  })),
  trees: DATA.trees.map(([x, y, s]) => ({ x, y, s })),
};

function tileAt(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return 'void';
  return MAP.tiles[iy][ix];
}
function walkable(x, y) {
  const t = tileAt(x, y);
  return t !== 'void' && t !== 'water' && t !== 'building' && t !== 'block' && t !== 'tree';
}
function areaAt(x, y) {
  for (const a of AREAS) if (x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h) return a.name;
  return 'Zona Rural';
}
function standable(x, y) { // cabe o personagem (raio 0,22 tile)
  const r = 0.22;
  return walkable(x - r, y - r) && walkable(x + r, y - r) &&
    walkable(x - r, y + r) && walkable(x + r, y + r);
}
function nearestWalkable(x, y, maxR) {
  if (walkable(x, y)) return { x, y };
  const R = maxR || 16;
  let best = null, bd = 1e18;
  for (let j = Math.floor(y) - R; j <= Math.floor(y) + R; j++)
    for (let i = Math.floor(x) - R; i <= Math.floor(x) + R; i++) {
      if (!walkable(i + 0.5, j + 0.5)) continue;
      const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
      if (d < bd) { bd = d; best = { x: i + 0.5, y: j + 0.5 }; }
    }
  return best;
}
/* A* na grade fina (8,5 m/tile): caminho do clique seguindo as ruas
   reais, contornando predios/quarteiroes/agua. Se o ponto clicado for
   solido, vai ao ponto livre mais perto; se for inalcancavel, para no
   ponto alcancavel mais proximo do destino. */
function findPath(sx, sy, tx, ty) {
  const start = nearestWalkable(sx, sy, 12);
  // destino precisa caber o personagem, nao so o centro do tile
  let goal = standable(tx, ty) ? { x: tx, y: ty } : null;
  if (!goal) {
    let bd = 1e18;
    for (let j = Math.floor(ty) - 40; j <= Math.floor(ty) + 40; j++)
      for (let i = Math.floor(tx) - 40; i <= Math.floor(tx) + 40; i++) {
        if (!standable(i + 0.5, j + 0.5)) continue;
        const d = Math.hypot(i + 0.5 - tx, j + 0.5 - ty);
        if (d < bd) { bd = d; goal = { x: i + 0.5, y: j + 0.5 }; }
      }
  }
  if (!start || !goal) return null;
  const si = Math.floor(start.x), sj = Math.floor(start.y);
  const gi = Math.floor(goal.x), gj = Math.floor(goal.y);
  const prev = new Int32Array(W * H).fill(-2);
  const gScore = new Float32Array(W * H).fill(Infinity);
  const closed = new Uint8Array(W * H);
  const heap = [], heapF = [];
  const push = (idx, f) => {
    heap.push(idx); heapF.push(f);
    let i = heap.length - 1;
    while (i > 0) { const par = (i - 1) >> 1; if (heapF[par] <= heapF[i]) break;
      [heap[par], heap[i]] = [heap[i], heap[par]]; [heapF[par], heapF[i]] = [heapF[i], heapF[par]]; i = par; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop(), lastF = heapF.pop();
    if (heap.length) {
      heap[0] = last; heapF[0] = lastF;
      let i = 0;
      for (;;) { let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < heap.length && heapF[l] < heapF[m]) m = l;
        if (r < heap.length && heapF[r] < heapF[m]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]]; [heapF[m], heapF[i]] = [heapF[i], heapF[m]]; i = m; }
    }
    return top;
  };
  const heur = (x, y) => { const dx = Math.abs(x - gi), dy = Math.abs(y - gj);
    return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
  const sIdx = sj * W + si, gIdx = gj * W + gi;
  prev[sIdx] = -1; gScore[sIdx] = 0; push(sIdx, heur(si, sj));
  let best = sIdx, bestH = heur(si, sj), expansions = 0;
  const DIRS = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  while (heap.length && expansions < 320000) {
    const cur = pop();
    if (closed[cur]) continue;
    closed[cur] = 1; expansions++;
    if (cur === gIdx) { best = cur; break; }
    const cx = cur % W, cy = (cur / W) | 0, ch = heur(cx, cy);
    if (ch < bestH) { bestH = ch; best = cur; }
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const nIdx = ny * W + nx;
      if (closed[nIdx] || !walkable(nx + 0.5, ny + 0.5)) continue;
      if (dx && dy && !walkable(cx + dx + 0.5, cy + 0.5) && !walkable(cx + 0.5, cy + dy + 0.5)) continue;
      const g = gScore[cur] + cost;
      if (g < gScore[nIdx]) { gScore[nIdx] = g; prev[nIdx] = cur; push(nIdx, g + heur(nx, ny)); }
    }
  }
  const reached = best === gIdx;
  const path = [];
  let cur = best;
  while (cur !== -1) { path.push({ x: (cur % W) + 0.5, y: ((cur / W) | 0) + 0.5 }); cur = prev[cur]; }
  path.reverse();
  if (reached) path.push(goal);
  if (path.length < 2) return null;
  // suaviza: corta atalhos com linha de visada livre (sem atravessar solido)
  const clear = (a, b) => {
    // respeita o raio do personagem (0,22 tile), senao ele prende na esquina
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.25));
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      if (!standable(x, y)) return false;
    }
    return true;
  };
  const smooth = [path[0]];
  let i = 0;
  while (i < path.length - 1) {
    let j = Math.min(path.length - 1, i + 240);
    while (j > i + 1 && !clear(path[i], path[j])) j--;
    smooth.push(path[j]); i = j;
  }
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
  module.exports = { W, H, SPAWN, AREAS, POINTS, STREET_LABELS, DATA, MAP, tileAt, walkable, areaAt, nearestWalkable, findPath, worldToScreen, screenToWorld };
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
  /* Personagem = referencia de tamanho (~57 px de altura no zoom 1, como
     no jogo atual); o MAPA foi adaptado a ele: grade fina de 8,5 m/tile,
     rua residencial ~2 tiles, casa tipica ~1,6x1,6 tiles com fachada de
     ~82 px. Zoom inicial 1 no celular mostra a rua e as casas em volta. */
  let zoom = window.innerWidth < 700 ? 1.0 : 1.12, vw = 0, vh = 0, dpr = 1;
  let path = null, pathIdx = 0, pathRun = false, marker = null, currentArea = '';
  const keys = {};
  const joy = { active: false, dx: 0, dy: 0 };

  const COLORS = {
    grass: ['#69a84f', '#63a149', '#71b356'], forest: ['#4d7d3c', '#47753a', '#548644'],
    field: ['#b7a35c', '#ac9854', '#c2ad66'], pavement: ['#b9b3a6', '#b0aa9d', '#c2bcb0'],
    plaza: ['#d8c9a8', '#d0c09c', '#e0d2b2'], asphalt: ['#4c4f55', '#484b51', '#52555c'],
    walkway: ['#c9b896', '#c2b08c', '#d2c09e'],
    dirt: ['#a07a4e', '#987248', '#aa8456'], concrete: ['#a9a9a2', '#a2a29b', '#b1b1aa'],
    water: ['#2e7fa8', '#2a77a0', '#3388b2'], pier: ['#9a7648', '#92703f', '#a37f50'],
    runway: ['#55585e', '#51545a', '#5a5d63'], building: ['#9a7a5c', '#93755a', '#a18062'],
    block: ['#c4a480', '#b99a76', '#cdb08a'],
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
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.35, Math.min(2.4, zoom * (e.deltaY < 0 ? 1.12 : 0.89))); }, { passive: false });
  document.getElementById('zin').addEventListener('click', () => { zoom = Math.min(2.4, zoom * 1.2); });
  document.getElementById('zout').addEventListener('click', () => { zoom = Math.max(0.35, zoom / 1.2); });

  function setDestination(clientX, clientY) {
    const w = screenToWorld(clientX - vw / 2, clientY - vh / 2, cam, zoom);
    const p = findPath(player.x, player.y, w.x, w.y);
    if (p && p.length > 1) {
      path = p.slice(1); pathIdx = 0; marker = p[p.length - 1];
      let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
      pathRun = len > 70; // destino longe: corre, senao a cidade real demora demais a pe
    }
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
    const r = 0.22;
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
      // joystick empurrado ate o fim tambem corre (celular nao tem Shift)
      const mag = Math.min(1, Math.hypot(sx, sy));
      const speed = run ? 7.0 : 3.6 + 3.4 * Math.max(0, (mag - 0.55) / 0.45);
      // tela -> mundo: direita da tela = (+x,-y); baixo da tela = (+x,+y)
      move(sx + sy, sy - sx, dt, speed);
    } else if (path && pathIdx < path.length) {
      const target = path[pathIdx];
      const dx = target.x - player.x, dy = target.y - player.y;
      if (Math.hypot(dx, dy) < (pathIdx === path.length - 1 ? 0.4 : 0.22)) { pathIdx++; if (pathIdx >= path.length) { path = null; marker = null; player.moving = false; } }
      else move(dx, dy, dt, (run || pathRun) ? 7.0 : 3.6);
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
    // porta (um pouco mais alta que o personagem) e janelas por pavimento
    const frontX = t => corners[3][0] + (corners[2][0] - corners[3][0]) * t;
    const frontY = t => corners[3][1] + (corners[2][1] - corners[3][1]) * t;
    ctx.fillStyle = 'rgba(70,45,30,.92)';
    ctx.fillRect(frontX(0.5) - 7.5 * zoom, frontY(0.5) - 60 * zoom, 15 * zoom, 60 * zoom);
    ctx.fillStyle = 'rgba(40,60,80,.78)';
    const n = Math.max(1, Math.round(b.w / 0.95));
    for (let rowY = 72 * zoom; rowY < bh - 6 * zoom; rowY += 30 * zoom)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        ctx.fillRect(frontX(t) - 6.5 * zoom, frontY(t) - rowY, 13 * zoom, 16 * zoom);
      }
    if (b.church) {
      const s = worldToScreen(b.x + b.w / 2, b.y + 1.2, cam, zoom);
      const tx = s.x + vw / 2, ty = s.y + vh / 2 - bh;
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(tx - 17 * zoom, ty - 92 * zoom, 34 * zoom, 94 * zoom);
      ctx.fillStyle = '#9a4a3a';
      ctx.beginPath(); ctx.moveTo(tx - 21 * zoom, ty - 92 * zoom); ctx.lineTo(tx, ty - 128 * zoom); ctx.lineTo(tx + 21 * zoom, ty - 92 * zoom); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, 3.4 * zoom);
      ctx.beginPath();
      ctx.moveTo(tx, ty - 152 * zoom); ctx.lineTo(tx, ty - 126 * zoom);
      ctx.moveTo(tx - 10 * zoom, ty - 144 * zoom); ctx.lineTo(tx + 10 * zoom, ty - 144 * zoom);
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
    const x = s.x + vw / 2, y = s.y + vh / 2, k = zoom * t.s * 1.9; // copa ~95 px, acima do personagem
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
    // so desenha o que esta na tela (grade fina: 759x742)
    const cornersW = [[-90, -190], [vw + 90, -190], [-90, vh + 60], [vw + 90, vh + 60]]
      .map(([sx, sy]) => screenToWorld(sx - vw / 2, sy - vh / 2, cam, zoom));
    const cx0 = Math.max(0, Math.floor(Math.min(...cornersW.map(c => c.x))));
    const cx1 = Math.min(W - 1, Math.ceil(Math.max(...cornersW.map(c => c.x))));
    const cy0 = Math.max(0, Math.floor(Math.min(...cornersW.map(c => c.y))));
    const cy1 = Math.min(H - 1, Math.ceil(Math.max(...cornersW.map(c => c.y))));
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
      } else if (t === 'runway' && (x + y) % 3 === 0) {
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
      ctx.beginPath(); ctx.ellipse(s.x + vw / 2, s.y + vh / 2, 15 * zoom * pulse, 7.5 * zoom * pulse, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd83d';
      ctx.beginPath(); ctx.arc(s.x + vw / 2, s.y + vh / 2, 3 * zoom, 0, 7); ctx.fill();
    }
    const objects = [];
    for (const b of MAP.buildings) {
      if (b.x + b.w < cx0 - 6 || b.x > cx1 + 6 || b.y + b.h < cy0 - 6 || b.y > cy1 + 6) continue;
      objects.push({ depth: b.x + b.w + b.y + b.h, draw: () => drawBuilding(b) });
    }
    for (const t of MAP.trees) {
      if (t.x < cx0 || t.x > cx1 || t.y < cy0 || t.y > cy1) continue;
      objects.push({ depth: t.x + t.y + 1, draw: () => drawTree(t) });
    }
    objects.push({ depth: player.x + player.y + 0.01, draw: () => drawPlayer(now) });
    objects.sort((a, b) => a.depth - b.depth).forEach(o => o.draw());

    // rotulos dos pontos importantes
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const p of POINTS) {
      if (Math.hypot(p.x - player.x, p.y - player.y) > 52) continue;
      const s = worldToScreen(p.x, p.y, cam, zoom);
      const x = s.x + vw / 2, y = s.y + vh / 2 - 16 * zoom;
      if (x < -80 || x > vw + 80 || y < 0 || y > vh) continue;
      const wText = ctx.measureText(p.name).width + 12;
      ctx.fillStyle = 'rgba(18,24,18,.68)';
      ctx.beginPath(); ctx.roundRect(x - wText / 2, y - 11, wText, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff6d8'; ctx.fillText(p.name, x, y + 2.5);
    }
    ctx.font = 'italic 600 11px system-ui, sans-serif';
    for (const p of STREET_LABELS) {
      if (Math.hypot(p.x - player.x, p.y - player.y) > 48) continue;
      const s = worldToScreen(p.x, p.y, cam, zoom);
      const x = s.x + vw / 2, y = s.y + vh / 2 - 8 * zoom;
      if (x < -80 || x > vw + 80 || y < 0 || y > vh) continue;
      const wText = ctx.measureText(p.name).width + 10;
      ctx.fillStyle = 'rgba(30,34,40,.62)';
      ctx.beginPath(); ctx.roundRect(x - wText / 2, y - 10, wText, 16, 8); ctx.fill();
      ctx.fillStyle = '#e8f0f8'; ctx.fillText(p.name, x, y + 1.5);
    }
    drawMinimap();
  }

  const MINI_COLORS = { grass: '#69a84f', forest: '#3f6d34', tree: '#35602e', field: '#b7a35c', pavement: '#b9b3a6', plaza: '#d8c9a8', asphalt: '#555', walkway: '#c9b896', dirt: '#a07a4e', concrete: '#aaa', water: '#2e7fa8', pier: '#9a7648', runway: '#666', building: '#8a5a40', block: '#c4a480' };
  // minimapa pre-renderizado em resolucao reduzida (grade fina nao precisa
  // de um pixel por tile); prioridade p/ agua/rua/predio nao sumirem
  const MINI_STEP = 4;
  const miniBase = document.createElement('canvas');
  miniBase.width = Math.ceil(W / MINI_STEP); miniBase.height = Math.ceil(H / MINI_STEP);
  (() => {
    const bctx = miniBase.getContext('2d');
    const PRIO = { water: 6, asphalt: 5, runway: 5, building: 4, plaza: 3, block: 2, tree: 1 };
    for (let by = 0; by < miniBase.height; by++) for (let bx = 0; bx < miniBase.width; bx++) {
      let best = 'grass', bp = -1;
      for (let y = by * MINI_STEP; y < Math.min(H, (by + 1) * MINI_STEP); y++)
        for (let x = bx * MINI_STEP; x < Math.min(W, (bx + 1) * MINI_STEP); x++) {
          const t = MAP.tiles[y][x], pr = PRIO[t] || 0;
          if (pr > bp) { bp = pr; best = t; }
        }
      bctx.fillStyle = MINI_COLORS[best] || '#69a84f';
      bctx.fillRect(bx, by, 1.05, 1.05);
    }
  })();
  function drawMinimap() {
    const mw = mini.width, mh = mini.height, sx = mw / W, sy = mh / H;
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(miniBase, 0, 0, mw, mh);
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
