#!/usr/bin/env node
/* Gera tiangua_mapa_dados.js a partir do mapa REAL de Tiangua (OpenStreetMap).
 *
 * Uso:
 *   node faz_tiangua_mapa.mjs            -> baixa o OSM (API oficial) e gera
 *   node faz_tiangua_mapa.mjs mapa.osm   -> usa um arquivo .osm ja baixado
 *
 * O nucleo urbano (ruas, BR-222, CE-187, predios, pracas, aerodromo) vem do
 * OpenStreetMap, sem desenho inventado: cada tile do nucleo corresponde a
 * ~8,5 m reais (grade fina, em escala com o personagem principal: rua
 * residencial com ~2 tiles de largura, casa tipica com ~2x2 tiles de
 * pegada e fachada mais alta que o personagem). Os arredores da historia
 * que ficam longe da mancha urbana
 * (Acude Jaburu a sudoeste, serra a oeste, zona rural/distrito ao norte,
 * galpoes da BR-222 a nordeste) sao comprimidos nas margens do mapa, nas
 * direcoes reais aproximadas, ligados por estradas.
 *
 * Dados do mapa: (c) OpenStreetMap contributors, licenca ODbL.
 * https://www.openstreetmap.org/copyright
 */
import { readFileSync, writeFileSync } from 'node:fs';

/* ---------------- extensao real do nucleo urbano ---------------- */
// Caixa que cobre a mancha urbana de Tiangua: centro, Santo Antonio,
// Frecheiras (sul), aerodromo Luiz Aragao (oeste) e saidas da BR-222/CE-187.
const BBOX = { minLat: -3.758, maxLat: -3.708, minLon: -41.029, maxLon: -40.978 };
const TILE_M = 8.5;                      // metros por tile (personagem = referencia de tamanho)
const M_PER_LAT = 110574, M_PER_LON = 111320 * Math.cos(-3.733 * Math.PI / 180);
const CORE_W = Math.round((BBOX.maxLon - BBOX.minLon) * M_PER_LON / TILE_M);
const CORE_H = Math.round((BBOX.maxLat - BBOX.minLat) * M_PER_LAT / TILE_M);
// Margens comprimidas dos arredores (tiles)
const OX = 44, OY = 36, EAST = 48, SOUTH = 56; // margens comprimidas, ja na grade fina
const W = OX + CORE_W + EAST, H = OY + CORE_H + SOUTH;

// lat/lon -> coordenadas de tile (float) na grade do jogo
const gx = lon => OX + (lon - BBOX.minLon) * M_PER_LON / TILE_M;
const gy = lat => OY + (BBOX.maxLat - lat) * M_PER_LAT / TILE_M;

/* ---------------- baixar / ler OSM ---------------- */
async function loadOsm() {
  const arg = process.argv[2];
  if (arg) return readFileSync(arg, 'utf8');
  const url = 'https://api.openstreetmap.org/api/0.6/map?bbox=' +
    [BBOX.minLon, BBOX.minLat, BBOX.maxLon, BBOX.maxLat].join(',');
  const res = await fetch(url, { headers: { 'User-Agent': 'tiangua-game-map/1.0 (prototipo de jogo)' } });
  if (!res.ok) throw new Error('OSM API respondeu ' + res.status);
  return res.text();
}

function parseOsm(xml) {
  const nodes = new Map();
  const decode = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  // alternativa de node vazio (<node .../>) vem primeiro para nao engolir os seguintes
  for (const m of xml.matchAll(/<node id="(\d+)"[^>]*lat="([-\d.]+)" lon="([-\d.]+)"[^>]*\/>|<node id="(\d+)"[^>]*lat="([-\d.]+)" lon="([-\d.]+)"[^>]*>([\s\S]*?)<\/node>/g)) {
    const id = m[1] || m[4], lat = +(m[2] || m[5]), lon = +(m[3] || m[6]);
    const tags = {};
    if (m[7]) for (const t of m[7].matchAll(/<tag k="([^"]*)" v="([^"]*)"\/>/g)) tags[t[1]] = decode(t[2]);
    nodes.set(id, { lat, lon, tags });
  }
  const ways = [];
  for (const m of xml.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
    const refs = [...m[2].matchAll(/<nd ref="(\d+)"\/>/g)].map(x => x[1]);
    const tags = {};
    for (const t of m[2].matchAll(/<tag k="([^"]*)" v="([^"]*)"\/>/g)) tags[t[1]] = decode(t[2]);
    const pts = refs.map(r => nodes.get(r)).filter(Boolean).map(n => [gx(n.lon), gy(n.lat)]);
    if (pts.length >= 2) ways.push({ id: m[1], tags, pts, closed: refs[0] === refs[refs.length - 1] });
  }
  return { nodes, ways };
}

/* ---------------- grade ---------------- */
const T = { grass: '.', forest: 'f', field: 'c', pavement: 'p', plaza: 'P', asphalt: 'a',
  walkway: 'w', dirt: 'd', concrete: 'k', water: '~', pier: 'i', runway: 'r', building: 'B', block: 'b', tree: 't' };
const grid = Array.from({ length: H }, () => new Array(W).fill(T.grass));
const inCore = (x, y) => x >= OX && x < OX + CORE_W && y >= OY && y < OY + CORE_H;
const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) grid[y][x] = t; };
const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? grid[y][x] : null;

function fillPolygon(pts, t, onlyCore = true, sub = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (onlyCore && !inCore(x, y)) continue;
    // ponto no poligono (subamostragem p/ pegadas menores que o tile)
    let inside = false;
    for (let sy = 0; sy < sub && !inside; sy++) for (let sx = 0; sx < sub && !inside; sx++) {
      const px = x + (sx + 0.5) / sub, py = y + (sy + 0.5) / sub;
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) hit = !hit;
      }
      inside = hit;
    }
    if (inside) set(x, y, t);
  }
}
// Linha grossa: carimba tiles ao longo do segmento (amostragem fina mantem
// a rua 4-conectada mesmo na diagonal).
function stampLine(pts, t, radius) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(len / 0.06));
    const px = len ? -(by - ay) / len : 0, py = len ? (bx - ax) / len : 0;
    for (let s = 0; s <= steps; s++) {
      const cx = ax + (bx - ax) * s / steps, cy = ay + (by - ay) * s / steps;
      for (let o = -radius; o <= radius + 0.001; o += 0.5) {
        set(Math.floor(cx + px * o), Math.floor(cy + py * o), t);
      }
    }
  }
}
function rect(x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t); }
function ellipse(cx, cy, rx, ry, t) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) set(x, y, t);
}
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

const xml = await loadOsm();
const { nodes, ways } = parseOsm(xml);
const stats = { ways: ways.length, highways: 0, highwayKm: 0, namedStreets: new Set(), buildings: 0 };

/* ---- base dos arredores comprimidos (antes do nucleo real) ---- */
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (x < OX) grid[y][x] = T.forest;                                   // serra a oeste
  else if (y < OY || x >= OX + CORE_W) grid[y][x] = hash(x, y) < 0.45 ? T.field : T.grass; // zona rural N/E
  else if (y >= OY + CORE_H) grid[y][x] = x < OX + CORE_W * 0.3 ? T.forest : (hash(x, y) < 0.4 ? T.field : T.grass);
}

/* ---- uso do solo, parques, agua (poligonos reais) ---- */
const protectedTiles = new Set(); // pracas/parques/aerodromo: nao viram quarteirao
for (const w of ways) {
  if (!w.closed) continue;
  const t = w.tags;
  if (t.leisure === 'park' || t.landuse === 'recreation_ground' || t.landuse === 'cemetery' || t.leisure === 'pitch') {
    fillPolygon(w.pts, t.leisure === 'pitch' ? T.grass : T.plaza);
  } else if (t.natural === 'wood' || t.landuse === 'forest') fillPolygon(w.pts, T.forest);
  else if (t.natural === 'water' || t.landuse === 'reservoir') fillPolygon(w.pts, T.water);
  else if (t.landuse === 'farmland' || t.landuse === 'orchard' || t.landuse === 'meadow') fillPolygon(w.pts, T.field);
  else if (t.aeroway === 'aerodrome') fillPolygon(w.pts, T.grass);
  else if (t.landuse === 'commercial' || t.landuse === 'industrial' || t.landuse === 'retail') fillPolygon(w.pts, T.concrete);
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
  if (grid[y][x] === T.plaza) protectedTiles.add(y * W + x);

/* ---- riachos reais (intermitentes) ---- */
for (const w of ways) if (w.tags.waterway) stampLine(w.pts, T.water, 0.35);

/* ---- predios reais (pegadas do OSM) ---- */
const buildings = [];
const namedPolys = [];
for (const w of ways) {
  if (!w.tags.building || !w.closed) continue;
  stats.buildings++;
  fillPolygon(w.pts, T.building, true, 2);
  if (w.tags.name) namedPolys.push(w.pts);
  const xs = w.pts.map(p => p[0]), ys = w.pts.map(p => p[1]);
  const bx = Math.max(...xs) - Math.min(...xs), by = Math.max(...ys) - Math.min(...ys);
  if (bx * by < 0.7 && !w.tags.name) continue; // construcao minuscula (<~50 m2): so colisao
  const levels = parseFloat(w.tags['building:levels']) || 1;
  buildings.push({
    x: +Math.min(...xs).toFixed(2), y: +Math.min(...ys).toFixed(2),
    w: +Math.max(1.1, bx).toFixed(2), h: +Math.max(1.1, by).toFixed(2),
    // fachada em px no zoom 1: casa de 1 pavimento ~80 px, bem acima dos
    // ~57 px do personagem; cada pavimento extra soma ~30 px
    height: Math.min(210, 52 + levels * 30),
    name: w.tags.name || '', church: w.tags.name === 'Igreja Matriz',
  });
}

/* ---- ruas reais ---- */
// raio em tiles de 8,5 m: rua residencial ~2 tiles de largura no desenho,
// avenida ~3-4, BR-222 ~5-6 (larguras reais aproximadas, com calcada)
const ROAD_R = { trunk: 1.15, primary: 0.95, secondary: 0.8, tertiary: 0.68, residential: 0.55,
  unclassified: 0.55, living_street: 0.5, service: 0.45, pedestrian: 0.55, footway: 0.3, path: 0.3, track: 0.5 };
for (const w of ways) {
  const hw = w.tags.highway;
  if (!hw || !(hw in ROAD_R)) continue;
  stats.highways++;
  if (w.tags.name) stats.namedStreets.add(w.tags.name);
  for (let i = 0; i < w.pts.length - 1; i++) {
    const mx = (w.pts[i][0] + w.pts[i + 1][0]) / 2, my = (w.pts[i][1] + w.pts[i + 1][1]) / 2;
    if (inCore(Math.floor(mx), Math.floor(my))) // so o trecho dentro do mapa
      stats.highwayKm += Math.hypot(w.pts[i + 1][0] - w.pts[i][0], w.pts[i + 1][1] - w.pts[i][1]) * TILE_M / 1000;
  }
  const dirt = hw === 'track' || hw === 'path' || /unpaved|dirt|ground|gravel/.test(w.tags.surface || '');
  const t = hw === 'pedestrian' || hw === 'footway' ? T.walkway : dirt ? T.dirt : T.asphalt;
  stampLine(w.pts, t, ROAD_R[hw]);
}
for (const pts of namedPolys) fillPolygon(pts, T.building, true, 2);
/* pista real do aerodromo Luiz Aragao */
for (const w of ways) if (w.tags.aeroway === 'runway') stampLine(w.pts, T.runway, 1.7);

/* ---- interior dos quarteiroes urbanos vira bloco solido ----
   Sem isso o clique cortaria pelos quintais; assim o caminho segue as
   ruas reais. Pracas/parques e agua ficam livres. */
const nearBuilding = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (grid[y][x] !== T.building) continue;
  for (let j = y - 9; j <= y + 9; j++) for (let i = x - 9; i <= x + 9; i++)
    if (i >= 0 && j >= 0 && i < W && j < H) nearBuilding[j * W + i] = 1;
}
// Densidade de ruas reais: onde a malha e urbana, o miolo do quarteirao
// vira bloco solido mesmo sem pegada de predio mapeada no OSM.
const roadMask = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
  if ([T.asphalt, T.walkway].includes(grid[y][x])) roadMask[y * W + x] = 1;
const integral = new Int32Array((W + 1) * (H + 1));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
  integral[(y + 1) * (W + 1) + x + 1] = roadMask[y * W + x] + integral[y * (W + 1) + x + 1] +
    integral[(y + 1) * (W + 1) + x] - integral[y * (W + 1) + x];
const roadDensity = (x, y, r) => {
  const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r);
  const x1 = Math.min(W, x + r + 1), y1 = Math.min(H, y + r + 1);
  return integral[y1 * (W + 1) + x1] - integral[y0 * (W + 1) + x1] -
    integral[y1 * (W + 1) + x0] + integral[y0 * (W + 1) + x0];
};
for (let y = OY; y < OY + CORE_H; y++) for (let x = OX; x < OX + CORE_W; x++) {
  const t = grid[y][x];
  const urban = nearBuilding[y * W + x] || roadDensity(x, y, 14) >= 90;
  if (urban && (t === T.grass || t === T.field || t === T.concrete || t === T.pavement) &&
      !protectedTiles.has(y * W + x)) grid[y][x] = T.block;
}

/* ================= arredores comprimidos da historia =================
   Mesma grade fina do nucleo (8,5 m/tile): casas, galpoes, pier e estradas
   dos arredores tambem em escala com o personagem. */
const line = (pts, t, r = 0.55) => stampLine(pts, t, r);
const fakeBuildings = [];
const FB = (name, x, y, w, h, height) => {
  fakeBuildings.push({ x, y, w, h, height, name, church: false, fake: true });
  rect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h), T.building);
};

/* Serra a oeste: trilhas, mirante, cachoeira, acampamento.
   Liga com a cidade pelo aerodromo / Santo Antonio (oeste real). */
const serraTrailY = Math.round(gy(-3.7335));
line([[6, serraTrailY - 52], [26, serraTrailY - 30], [OX + 18, serraTrailY]], T.dirt, 0.45);
line([[26, serraTrailY - 30], [22, serraTrailY + 58], [OX + 12, serraTrailY + 108]], T.dirt, 0.45);
rect(4, serraTrailY - 64, 26, 18, T.plaza);                    // mirante
rect(8, serraTrailY + 30, 10, 34, T.water);                    // cachoeira
line([[18, serraTrailY + 46], [42, serraTrailY + 46]], T.dirt, 0.45);
rect(18, serraTrailY + 82, 22, 18, T.dirt);                    // acampamento
FB('Barracão do Acampamento', 21, serraTrailY + 86, 8, 6, 82);
FB('Barracão do Acampamento', 32, serraTrailY + 88, 7, 5.5, 78);

/* Acude Jaburu a sudoeste (direcao real; ~20 km comprimidos).
   Estrada sai da BR-222 no canto sudoeste do nucleo real. */
const jaburuRoadStart = [gx(-41.011), gy(-3.746)];
ellipse(105, H - 14, 108, 46, T.water);
ellipse(205, H - 6, 58, 28, T.water);
line([jaburuRoadStart, [118, OY + CORE_H + 14], [82, OY + CORE_H + 34], [68, OY + CORE_H + 48]], T.asphalt, 0.8);
line([[68, OY + CORE_H + 48], [88, H - 42]], T.dirt, 0.55);
rect(82, H - 46, 34, 3, T.pier);                               // pier sobre a agua
FB('Balneário do Jaburu', 52, OY + CORE_H + 38, 14, 10, 88);

/* Zona rural ao norte + distrito rural (esconderijo do Cap. 2).
   Estrada de terra ligando na avenida principal (norte real). */
const ruralX = Math.round(gx(-40.9905));
line([[ruralX, OY + 20], [ruralX + 22, 26], [ruralX + 80, 20]], T.dirt, 0.55);
line([[ruralX + 80, 20], [ruralX + 160, 28], [W - 20, 34]], T.dirt, 0.55);
for (let i = 0; i < 9; i++) {
  const hx = ruralX + 48 + (i % 3) * 22, hy = 6 + Math.floor(i / 3) * 13;
  FB(i === 4 ? 'Esconderijo (distrito rural)' : 'Casa do Distrito Rural', hx, hy, 7, 6, i === 4 ? 92 : 80);
}
line([[ruralX + 42, 24], [ruralX + 118, 24]], T.dirt, 0.45);
[[ruralX - 120, 12], [ruralX - 62, 26], [W - 50, 12], [W - 36, OY + 108], [W - 44, OY + 224], [W - 34, OY + 348]]
  .forEach(([x, y]) => FB('Sítio', x, y, 8, 6.5, 80));
line([[W - 44, OY + 108], [OX + CORE_W - 14, OY + 122]], T.dirt, 0.45);
line([[W - 44, OY + 224], [OX + CORE_W - 14, OY + 238]], T.dirt, 0.45);

/* Distrito industrial / galpoes na saida nordeste da BR-222 (real).
   A BR real sai do nucleo a nordeste; prolongamos e pomos os galpoes
   ficticios da historia ao lado dela. */
const brExit = [gx(-40.980), gy(-3.711)];
line([brExit, [W - 28, 28], [W - 6, 10]], T.asphalt, 1.15);
FB('Galpão de Seu Nestor', W - 58, 36, 26, 16, 104);
FB('Terminal de Cargas', W - 54, 62, 30, 18, 116);
FB('Galpão Logístico', W - 58, 92, 22, 16, 98);
FB('Oficina de Jonas', W - 32, 92, 18, 14, 88);
rect(W - 58, 114, 34, 14, T.concrete);                         // patio de veiculos
line([[W - 44, 50], [W - 44, 122]], T.asphalt, 0.6);

/* casas ficticias da historia sobre ruas reais */
const tiaPos = [gx(-41.0046), gy(-3.7246)];                  // Santo Antonio (oeste)
const heitorPos = [gx(-40.9868), gy(-3.7462)];               // Frecheiras (sul, CE-187)
FB('Casa da Tia de Valéria', tiaPos[0], tiaPos[1], 7, 6, 92);
FB('Casa de Heitor', heitorPos[0], heitorPos[1], 7, 6, 92);
FB('Hangar', gx(-41.0205), gy(-3.7378), 12, 8, 92);           // junto ao aerodromo real

/* praca da Matriz livre para o spawn (Largo Padre Jose Tomaz, real) */
const spawn = { x: gx(-40.99205), y: gy(-3.73105) };
rect(Math.floor(spawn.x) - 3, Math.floor(spawn.y) - 3, 7, 7, T.plaza);

/* arvores: serra, parques, zona rural e margens (solidas).
   Densidade por tile menor que na grade grossa: a copa desenhada tem
   ~90 px, entao nao precisa de uma arvore em cada tile. */
const trees = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const t = grid[y][x];
  if (t !== T.forest && t !== T.grass && t !== T.field) continue;
  const density = t === T.forest ? 0.1 : inCore(x, y) ? 0.003 : 0.012;
  if (hash(x * 3 + 1, y * 5 + 2) < density &&
      Math.hypot(x - spawn.x, y - spawn.y) > 12) {
    grid[y][x] = T.tree;
    trees.push([x, y, +(0.85 + hash(x, y * 7) * 0.5).toFixed(2)]);
  }
}

/* ---------------- pontos, areas, rotulos de ruas ---------------- */
const P = (name, lat, lon, area) => ({ name, x: +gx(lon).toFixed(1), y: +gy(lat).toFixed(1), area });
const POINTS = [
  P('Igreja Matriz', -3.730969, -40.991472, 'Centro'),
  { name: 'Praça da Matriz', x: +spawn.x.toFixed(1), y: +spawn.y.toFixed(1), area: 'Centro' },
  P('Mercado / Ceasa', -3.720833, -40.996449, 'Centro'),
  P('Rodoviária de Tianguá', -3.715675, -40.988725, 'Centro'),
  P('Hospital São Camilo', -3.725267, -40.991314, 'Centro'),
  P('Faculdade Via Sapiens', -3.719807, -40.990614, 'Centro'),
  P('Praça Jacques Nunes', -3.724392, -40.990965, 'Centro'),
  P('Praça São Francisco', -3.726568, -40.991695, 'Centro'),
  { name: 'Casa da Tia de Valéria', x: +(tiaPos[0] + 3.5).toFixed(1), y: +(tiaPos[1] + 8.5).toFixed(1), area: 'Santo Antônio' },
  { name: 'Casa de Heitor', x: +(heitorPos[0] + 3.5).toFixed(1), y: +(heitorPos[1] + 8.5).toFixed(1), area: 'Frecheiras' },
  P('Aeródromo Luiz Aragão', -3.740172, -41.024046, 'Aeródromo'),
  { name: 'Galpão de Seu Nestor', x: W - 45, y: 56, area: 'Distrito Industrial · BR-222' },
  { name: 'Terminal de Cargas', x: W - 39, y: 84, area: 'Distrito Industrial · BR-222' },
  { name: 'Pátio de Veículos', x: W - 41, y: 121, area: 'Distrito Industrial · BR-222' },
  { name: 'Oficina de Jonas', x: W - 23, y: 110, area: 'Distrito Industrial · BR-222' },
  { name: 'Píer do Jaburu', x: 99, y: H - 44.5, area: 'Açude Jaburu' },
  { name: 'Balneário do Jaburu', x: 59, y: OY + CORE_H + 52, area: 'Açude Jaburu' },
  { name: 'Mirante da Serra', x: 17, y: serraTrailY - 55, area: 'Serra da Ibiapaba' },
  { name: 'Cachoeira', x: 24, y: serraTrailY + 48, area: 'Serra da Ibiapaba' },
  { name: 'Acampamento da Serra', x: 29, y: serraTrailY + 96, area: 'Serra da Ibiapaba' },
  { name: 'Distrito Rural (esconderijo)', x: ruralX + 73.5, y: 28, area: 'Distrito Rural' },
];
const box = (name, lat1, lon1, lat2, lon2) => ({
  name, x: Math.round(gx(lon1)), y: Math.round(gy(lat1)),
  w: Math.round(gx(lon2) - gx(lon1)), h: Math.round(gy(lat2) - gy(lat1)),
});
const AREAS = [
  { name: 'Açude Jaburu', x: 0, y: OY + CORE_H + 20, w: 280, h: SOUTH - 20 },
  { name: 'Distrito Industrial · BR-222', x: W - 72, y: 0, w: 72, h: 140 },
  { name: 'Distrito Rural', x: ruralX + 30, y: 0, w: 130, h: OY + 8 },
  { name: 'Serra da Ibiapaba', x: 0, y: 0, w: OX + 8, h: H },
  box('Aeródromo', -3.7335, -41.029, -3.7435, -41.016),
  box('Centro', -3.713, -40.9985, -3.736, -40.9865),
  box('Santo Antônio', -3.717, -41.014, -3.734, -40.9975),
  box('Frecheiras', -3.739, -40.995, -3.758, -40.979),
  { name: 'Zona Rural', x: 0, y: 0, w: W, h: H },
];
/* rotulos de ruas principais reais: posicao = ponto da via mais perto do centro */
function streetLabel(name, nearLat, nearLon) {
  let best = null, bd = 1e18;
  for (const w of ways) {
    if (w.tags.name !== name && w.tags.ref !== name) continue;
    for (const [x, y] of w.pts) {
      const d = Math.hypot(x - gx(nearLon), y - gy(nearLat));
      if (d < bd) { bd = d; best = { name, x: +x.toFixed(1), y: +y.toFixed(1) }; }
    }
  }
  return best;
}
const STREET_LABELS = [
  streetLabel('BR-222', -3.716, -40.984), streetLabel('BR-222', -3.742, -41.008),
  streetLabel('CE-187', -3.748, -40.986), streetLabel('Avenida Prefeito Jacques Nunes', -3.733, -40.9915),
  streetLabel('Largo Padre José Tomaz', -3.731, -40.9923),
  streetLabel('Avenida Tabelião Luiz Nogueira Lima', -3.7334, -41.004),
  streetLabel('Rua Zeferino Ferreira', -3.7323, -40.9983),
  streetLabel('Avenida Moisés Moita', -3.728, -40.993),
  streetLabel('Rua Capitão Joaquim Lourenço', -3.729, -40.99),
  streetLabel('Rodovia da Confiança', -3.753, -40.983),
].filter(Boolean);
STREET_LABELS[0].name = 'BR-222'; STREET_LABELS[1].name = 'BR-222 · saída p/ Jaburu';

for (let i = trees.length - 1; i >= 0; i--) {
  const [tx, ty] = trees[i];
  if (POINTS.some(p => Math.hypot(p.x - tx, p.y - ty) < 7)) {
    grid[ty][tx] = T.grass; trees.splice(i, 1);
  }
}
const allBuildings = buildings.concat(fakeBuildings)
  .map(b => [b.x, b.y, b.w, b.h, b.height, b.name, b.church ? 1 : 0, b.fake ? 1 : 0]);
const rows = grid.map(r => r.join(''));
let walkable = 0;
for (const r of rows) for (const c of r) if (!'~Bt'.includes(c)) walkable++;

const data = {
  W, H, tileMeters: TILE_M, bbox: BBOX, core: { x: OX, y: OY, w: CORE_W, h: CORE_H },
  spawn: { x: +spawn.x.toFixed(2), y: +spawn.y.toFixed(2) },
  tiles: rows, buildings: allBuildings, trees, points: POINTS, areas: AREAS,
  streetLabels: STREET_LABELS,
  stats: { osmWays: stats.ways, highways: stats.highways, highwayKm: +stats.highwayKm.toFixed(1),
    namedStreets: stats.namedStreets.size, osmBuildings: stats.buildings, walkableTiles: walkable },
  attribution: '© OpenStreetMap contributors',
};
const out = '/* Gerado por faz_tiangua_mapa.mjs a partir do OpenStreetMap (ODbL).\n' +
  '   Mapa: (c) OpenStreetMap contributors - https://www.openstreetmap.org/copyright */\n' +
  'const TIANGUA_DADOS = ' + JSON.stringify(data) + ';\n' +
  "if (typeof module !== 'undefined' && module.exports) module.exports = TIANGUA_DADOS;\n";
writeFileSync(new URL('./tiangua_mapa_dados.js', import.meta.url), out);
console.log('grade', W + 'x' + H, 'nucleo real', CORE_W + 'x' + CORE_H, 'tile ~' + TILE_M + 'm');
console.log('ruas OSM:', stats.highways, 'vias,', stats.highwayKm.toFixed(1), 'km,', stats.namedStreets.size, 'nomes de rua');
console.log('predios OSM:', stats.buildings, '| tiles transitaveis:', walkable, '| arvores:', trees.length);
console.log('spawn (praca da Matriz):', data.spawn);
