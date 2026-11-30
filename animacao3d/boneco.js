// Boneco 3D (físico atlético, referência colada pelo dono em 2026-11-24) + renderizador pixel art com paleta fixa.
// Usado por previa.html, jogar.html, o jogo (mundo3d.html) e o modelador (modelador.html). Precisa de three.min.js carregado antes.
// MODELO_BONECO (opcional, definido antes deste arquivo) ajusta o desenho: { geral: {altura, cabeca, engrossa, roupa, cabelo, barba, flat, meshy}, cores: {classe: {tons:[4 hex], contorno, linha}}, partes: {nome: {dx,dy,dz,sx,sy,sz,oculto}} }
const MODELO = (typeof MODELO_BONECO !== 'undefined' && MODELO_BONECO) || {}, GER = MODELO.geral || {}, OV = MODELO.partes || {};
const ALTURA_PX = GER.altura ?? 55, CABECA_ESC = GER.cabeca ?? 1.5, ALTURA_M = 1.76 + .24 * (CABECA_ESC - 1), PPM = ALTURA_PX / ALTURA_M;   // altura do boneco em pixels (55 = tamanho original do personagem desenhado)
const FW = Math.ceil(ALTURA_PX * 1.3 / 8) * 8, FH = FW;   // quadro quadrado com folga para braços e passos
const PAL = {   // paleta do personagem base desenhado pelo dono (+ 1 tom de brilho); cabelo claro como na referência
  pele: ['#c19276', '#d6a88f', '#ddb8a3', '#e9cdbc'], cueca: ['#3f3f3f', '#6a6a6a', '#7f7f7f', '#969696'], olho: ['#3c2a19', '#3c2a19', '#3c2a19', '#ffffff'], cabelo: ['#a8947c', '#c4b299', '#d9c9b0', '#efe5d3'] };
const CONTORNO = { pele: '#6e4e39', cueca: '#3f3f3f', olho: '#3c2a19', cabelo: '#6e4e39' };
const LINHA = { pele: '#9c7458', cueca: '#3f3f3f', olho: '#3c2a19', cabelo: '#8a7254' };   // linha entre peças
// Cor do modelo do Meshy: cinza claro liso, sem tons de sombra (1 cor por peça). meshy=false volta à pele do personagem base.
const COR_MESHY = GER.meshy ?? true;
if (COR_MESHY) { const f = c => [c, c, c, c]; PAL.pele = f('#cdc9c3'); PAL.cueca = f('#8d8a85'); CONTORNO.pele = '#4d4a46'; CONTORNO.cueca = '#3a3835'; LINHA.pele = '#9a968f'; LINHA.cueca = '#3a3835'; }
const ENGROSSA = GER.engrossa ?? 1.2, COM_CABELO = GER.cabelo ?? false, COM_BARBA = GER.barba ?? false, ROUPA = GER.roupa ?? false, FLAT = GER.flat ?? false, H0 = .93;   // H0: altura do quadril em pé
// Roupa (opcional): camiseta, calça e sapato; cabelo e barba. flat: um tom só por peça.
Object.assign(PAL, { camisa: ['#4b2a5a', '#6a3a80', '#7d4a96', '#9660b0'], calca: ['#1c2230', '#2a3244', '#333c52', '#3e4962'], sapato: ['#2f2018', '#4a3524', '#5a4230', '#6c5240'] });
Object.assign(CONTORNO, { camisa: '#2a1736', calca: '#12161f', sapato: '#1d130d' }); Object.assign(LINHA, { camisa: '#3a2048', calca: '#161b27', sapato: '#241810' });
if (COM_CABELO || COM_BARBA) { PAL.cabelo = ['#2e2218', '#4a3a2e', '#5a4838', '#6b5a48']; CONTORNO.cabelo = '#1d140d'; LINHA.cabelo = '#2a1d12'; }
for (const [k, c] of Object.entries(MODELO.cores || {})) { if (!PAL[k]) continue; if (c.tons) PAL[k] = c.tons.slice(); if (c.contorno) CONTORNO[k] = c.contorno; if (c.linha) LINHA[k] = c.linha; }   // cores editadas no modelador
if (FLAT) for (const k in PAL) PAL[k] = PAL[k].map(() => PAL[k][2]);
const cl = c => ROUPA ? ({ torso: 'camisa', manga: 'camisa', perna: 'calca', pe: 'sapato' })[c] : 'pele';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const T = THREE, partes = [];
function osso(pai, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; }
let cabecaRef = null;   // a cabeça não engrossa
function peca(o, geo, cls, x = 0, y = 0, z = 0, esc = [1, 1, 1], rot) { const m = new T.Mesh(geo, new T.MeshBasicMaterial()); m.position.set(x, y, z); let naCabeca = false; for (let p = o; p; p = p.parent) if (p === cabecaRef) naCabeca = true; const g = naCabeca ? 1 : ENGROSSA; m.scale.set(esc[0] * g, esc[1], esc[2] * g); if (rot) m.rotation.set(...rot); o.add(m); partes.push({ mesh: m, cls, id: partes.length + 1 }); return m; }
// peça com nome, editável no modelador: lado = -1/0/1 (o ajuste dx é espelhado: positivo = para fora); dx/dy/dz em metros nos eixos da peça (lado, comprimento, frente); sx/sy/sz multiplicam o tamanho
function pc(nome, lado, o, geo, cls, x = 0, y = 0, z = 0, esc = [1, 1, 1], rot) {
  const ov = OV[nome] || {}; if (ov.oculto) return null;
  const m = peca(o, geo, cls, x + (ov.dx || 0) * (lado || 1), y + (ov.dy || 0), z + (ov.dz || 0), [esc[0] * (ov.sx ?? 1), esc[1] * (ov.sy ?? 1), esc[2] * (ov.sz ?? 1)], rot);
  const p = partes[partes.length - 1]; p.nome = nome; p.lado = lado; return m;
}
const cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 14), esf = r => new T.SphereGeometry(r, 18, 14), cil = (rt, rb, h) => new T.CylinderGeometry(rt, rb, h, 14);
// ----- anatomia: homem adulto com as proporções do cânone de 7,25 cabeças (altura 1,75 m), medidas em metros a partir do chão -----
// quadril (cabeça do fêmur) .93 · joelho .50 · tornozelo .07 · cintura 1,05 · mamilos 1,28 · ombro (articulação) 1,42 · queixo 1,51 · topo da cabeça 1,75
// braço .325 · antebraço .255 · mão .19 · coxa .43 · canela .43 · largura dos ombros .45 · largura da pelve .33
const raiz = new T.Group(), quadril = osso(raiz, 0, H0, 0), tronco = osso(quadril, 0, .02, 0), pescoco = osso(tronco, 0, .5, 0);
pc('Pelve', 0, quadril, esf(.16), cl('perna'), 0, -.02, -.005, [1.0, .62, .64]);
pc('Cós / quadril', 0, quadril, esf(.17), ROUPA ? 'calca' : 'cueca', 0, -.035, -.005, [1.0, .62, .7]);   // cueca box ou cós da calça
for (const s of [-1, 1]) pc('Glúteo', s, quadril, esf(.08), ROUPA ? 'calca' : 'cueca', s * .075, -.06, -.085, [1, 1, .85]);   // vistos de costas
pc('Cintura e abdômen', 0, tronco, esf(.14), cl('torso'), 0, .13, 0, [1.0, .9, .7]);
pc('Caixa torácica', 0, tronco, esf(.18), cl('torso'), 0, .31, -.005, [1.05, .95, .68]);
for (const s of [-1, 1]) pc('Peitoral', s, tronco, esf(.07), cl('torso'), s * .075, .34, .065, [1.1, .85, .5]);
pc('Trapézio', 0, tronco, esf(.085), cl('torso'), 0, .42, -.02, [1.45, .34, .72]);
pc('Pescoço', 0, pescoco, cil(.058, .066, .1), 'pele', 0, .01, .005);
const cabeca = osso(pescoco, 0, .06, 0); cabecaRef = cabeca; cabeca.scale.setScalar(CABECA_ESC);   // cabeça maior que a real, para ler bem em poucos pixels
pc('Crânio', 0, cabeca, esf(.098), 'pele', 0, .14, -.005, [1.18, 1.2, 1.12]);
pc('Maxilar e queixo', 0, cabeca, esf(.07), 'pele', 0, .055, .035, [1.15, .85, 1.0]);
for (const s of [-1, 1]) pc('Orelha', s, cabeca, esf(.022), 'pele', s * .112, .13, 0, [.5, 1.3, 1]);
// (sem olhos nem nariz: rosto liso como os bonecos articulados)
if (COM_CABELO) pc('Cabelo', 0, cabeca, esf(.106), 'cabelo', 0, .172, -.02, [1.17, 1.02, 1.1]);   // cobre o alto e o fundo do crânio; a testa fica à mostra
if (COM_BARBA) pc('Barba', 0, cabeca, esf(.076), 'cabelo', 0, .042, .05, [1.22, .86, .92]);   // maxilar e queixo
const lados = {};
for (const s of [-1, 1]) {   // s=+1: lado +x
  const ombro = osso(tronco, s * .205, .425, 0), cotovelo = osso(ombro, 0, -.325, 0), pulso = osso(cotovelo, 0, -.255, 0);
  pc('Deltoide', s, ombro, esf(.072), cl('manga'), 0, -.02, 0, [1, 1.05, 1]);
  if (ROUPA) pc('Manga', s, ombro, cil(.068, .066, .1), 'camisa', 0, -.09, 0);   // manga curta
  pc('Braço', s, ombro, cap(.06, .19), 'pele', 0, -.165, 0, [1, 1, .95]);
  pc('Cotovelo', s, cotovelo, esf(.05), 'pele', 0, 0, 0); pc('Antebraço', s, cotovelo, cap(.052, .13), 'pele', 0, -.135, 0, [1.05, 1, .95]);
  // mão FECHADA (punho): bloco arredondado grande + nós dos dedos + polegar atravessado na frente
  pc('Punho', s, pulso, esf(.05), 'pele', 0, -.058, .004, [.98, 1.04, 1.06]);
  pc('Nós dos dedos', s, pulso, esf(.034), 'pele', 0, -.098, .02, [1.35, .8, 1.0]);
  pc('Polegar', s, pulso, cap(.02, .03), 'pele', s * -.016, -.07, .052, [1, 1, 1], [0, 0, s * 1.35]);   // dobrado por cima dos dedos, do lado de dentro
  const quad = osso(quadril, s * .095, -.03, 0), joelho = osso(quad, 0, -.43, 0), tornozelo = osso(joelho, 0, -.43, 0);
  pc('Coxa', s, quad, cap(.092, .24), cl('perna'), 0, -.215, .005, [1.05, 1, 1.05]); pc('Perna da calça / cueca', s, quad, cil(.1, .098, .17), ROUPA ? 'calca' : 'cueca', 0, -.07, 0);
  pc('Joelho', s, joelho, esf(.075), cl('perna'), 0, 0, .005); pc('Canela', s, joelho, cap(.062, .28), cl('perna'), 0, -.215, 0, [1.12, 1, 1]);
  pc('Panturrilha', s, joelho, esf(.075), cl('perna'), 0, -.12, -.025, [1.1, 1.5, 1]);
  pc('Tornozelo', s, tornozelo, esf(.036), cl('perna'), 0, 0, 0); pc('Pé', s, tornozelo, new T.BoxGeometry(.1, .065, .25), cl('pe'), 0, -.03, .06);
  lados[s] = { ombro, cotovelo, quad, joelho, tornozelo };
}
// ----- renderização -----
const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
const rd = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, preserveDrawingBuffer: true }); rd.setPixelRatio(1); rd.setSize(FW, FH, false); rd.setClearColor(0, 0);
const cena = new T.Scene(); cena.add(raiz);
const luz = new T.DirectionalLight(0xffffff, 1); luz.position.set(-1, 1.4, 1.2); cena.add(luz);
const viewH = FH / PPM, cam = new T.OrthographicCamera(-viewH / 2, viewH / 2, viewH / 2, -viewH / 2, .1, 20);   // 31,4 px por metro (1,75 m = 55 px)
function camera(yawGraus) { const d = 6, el = 22 * Math.PI / 180, yaw = yawGraus * Math.PI / 180; cam.position.set(Math.sin(yaw) * Math.cos(el) * d, .88 + Math.sin(el) * d, Math.cos(yaw) * Math.cos(el) * d); cam.lookAt(0, .88, 0); }
const lumM = new Map(), idM = new Map();
for (const p of partes) { lumM.set(p, new T.MeshLambertMaterial({ color: 0xffffff })); idM.set(p, new T.MeshBasicMaterial({ color: new T.Color(p.id / 255, 0, 0) })); }
function leitura() { const c = document.createElement('canvas'); c.width = FW; c.height = FH; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, FW, FH).data; }
function pixelArt() {   // dois passes (brilho e identidade da peça) -> cor da paleta + contorno
  luz.visible = true; for (const p of partes) p.mesh.material = lumM.get(p); rd.render(cena, cam); const L = leitura();
  luz.visible = false; for (const p of partes) p.mesh.material = idM.get(p); rd.render(cena, cam); const I = leitura();
  const out = new Uint8ClampedArray(FW * FH * 4), id = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH) ? 0 : (I[(y * FW + x) * 4 + 3] ? Math.round(I[(y * FW + x) * 4]) : 0);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const a = id(x, y); if (!a) continue; const cl = partes[a - 1].cls, i = (y * FW + x) * 4;
    const v = (L[i] + L[i + 1] + L[i + 2]) / 3 / 255, k = v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3;
    let col = hex(PAL[cl][k]); const nb = [id(x - 1, y), id(x + 1, y), id(x, y - 1), id(x, y + 1)];
    if (nb.some(n => n === 0)) col = hex(CONTORNO[cl]); else if (nb.some(n => n !== a && n > a)) col = hex(LINHA[cl]);
    out.set([col[0], col[1], col[2], 255], i);
  }
  return out;
}
