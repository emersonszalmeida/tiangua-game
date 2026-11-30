// Boneco 3D feito de primitivas (esferas, caixas, cápsulas) com as PROPORÇÕES E CORES do personagem original desenhado (cabeça 31%, tronco 35%, pernas 33% da altura; barba; camiseta verde). Mesma interface do boneco.js, então as animações do Mixamo (mixamo.js) funcionam nele.
// Usado por previa.html, jogar.html, o jogo (mundo3d.html) e o modelador (modelador.html). Precisa de three.min.js carregado antes.
// MODELO_BONECO (opcional, definido antes deste arquivo) ajusta o desenho: { geral: {altura, cabeca, engrossa, roupa, cabelo, barba, flat, meshy}, cores: {classe: {tons:[4 hex], contorno, linha}}, partes: {nome: {dx,dy,dz,sx,sy,sz,oculto}} }
const MODELO = (typeof MODELO_BONECO !== 'undefined' && MODELO_BONECO) || {}, GER = MODELO.geral || {}, OV = MODELO.partes || {};
const ALTURA_PX = GER.altura ?? 65, CABECA_ESC = GER.cabeca ?? 1, ALTURA_M = 1.76 + .24 * (CABECA_ESC - 1), PPM = ALTURA_PX / ALTURA_M;   // altura do boneco em pixels (55 = tamanho original do personagem desenhado)
const FW = Math.ceil(ALTURA_PX * 1.3 / 8) * 8, FH = FW;   // quadro quadrado com folga para braços e passos
const PAL = {   // paleta do personagem base desenhado pelo dono (+ 1 tom de brilho); cabelo claro como na referência
  pele: ['#c19276', '#d6a88f', '#ddb8a3', '#e9cdbc'], cueca: ['#3f3f3f', '#6a6a6a', '#7f7f7f', '#969696'], olho: ['#3c2a19', '#3c2a19', '#3c2a19', '#ffffff'], cabelo: ['#a8947c', '#c4b299', '#d9c9b0', '#efe5d3'] };
const CONTORNO = { pele: '#6e4e39', cueca: '#3f3f3f', olho: '#3c2a19', cabelo: '#6e4e39' };
const LINHA = { pele: '#9c7458', cueca: '#3f3f3f', olho: '#3c2a19', cabelo: '#8a7254' };   // linha entre peças
// Cor do modelo do Meshy: cinza claro liso, sem tons de sombra (1 cor por peça). meshy=false volta à pele do personagem base.
const COR_MESHY = GER.meshy ?? false;
if (COR_MESHY) { const f = c => [c, c, c, c]; PAL.pele = f('#cdc9c3'); PAL.cueca = f('#8d8a85'); CONTORNO.pele = '#4d4a46'; CONTORNO.cueca = '#3a3835'; LINHA.pele = '#9a968f'; LINHA.cueca = '#3a3835'; }
const ENGROSSA = GER.engrossa ?? 1, COM_CABELO = GER.cabelo ?? false, COM_BARBA = GER.barba ?? false, TONS = GER.tons ?? 2, ROUPA = GER.roupa ?? true, FLAT = GER.flat ?? false, H0 = .58;   // H0: altura do quadril em pé
// Roupa (opcional): camiseta, calça e sapato; cabelo e barba. flat: um tom só por peça.
Object.assign(PAL, { camisa: ['#4b2a5a', '#6a3a80', '#7d4a96', '#9660b0'], calca: ['#1c2230', '#2a3244', '#333c52', '#3e4962'], sapato: ['#2f2018', '#4a3524', '#5a4230', '#6c5240'] });
Object.assign(CONTORNO, { camisa: '#2a1736', calca: '#12161f', sapato: '#1d130d' }); Object.assign(LINHA, { camisa: '#3a2048', calca: '#161b27', sapato: '#241810' });
if (COM_CABELO || COM_BARBA) { PAL.cabelo = ['#2e2218', '#4a3a2e', '#5a4838', '#6b5a48']; CONTORNO.cabelo = '#1d140d'; LINHA.cabelo = '#2a1d12'; }
const ORIG = { pele: { tons: ['#b4896e', '#c19276', '#ddb8a3', '#eac2aa'], contorno: '#6e4e39', linha: '#9c7458' }, camisa: { tons: ['#4b4936', '#6e6a52', '#9c9873', '#b3af8a'], contorno: '#4b4936', linha: '#5e5a44' }, calca: { tons: ['#1c252e', '#2a333b', '#353e47', '#4e5a66'], contorno: '#1c252e', linha: '#242d36' }, sapato: { tons: ['#211812', '#382c20', '#533127', '#68533e'], contorno: '#211812', linha: '#2a1e16' }, cabelo: { tons: ['#362826', '#4e3f3e', '#5e4e4d', '#76625f'], contorno: '#362826', linha: '#3f302e' } };   // cores exatas do sprite original
for (const [k, c] of Object.entries({ ...(COR_MESHY ? {} : ORIG), ...(MODELO.cores || {}) })) { if (!PAL[k]) continue; if (c.tons) PAL[k] = c.tons.slice(); if (c.contorno) CONTORNO[k] = c.contorno; if (c.linha) LINHA[k] = c.linha; }   // cores editadas no modelador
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
// ----- anatomia: proporções medidas no sprite original (55 px): cabeça+pescoço 31%, tronco 35%, pernas 33%. Em metros a partir do chão (altura total ~1,74 m) -----
// quadril .58 · joelho .31 · tornozelo .05 · ombro (articulação) 1,06 · base do pescoço 1,16 · topo da cabeça 1,74 · ombros ±.26 · pernas ±.105
const raiz = new T.Group(), quadril = osso(raiz, 0, H0, 0), tronco = osso(quadril, 0, .02, 0), pescoco = osso(tronco, 0, .56, 0);
const caixa = (w, h, d) => new T.BoxGeometry(w, h, d);
// cabeça pelas SILHUETAS desenhadas pelo dono (16x20 px de frente e de lado): em cada linha, uma seção superelíptica com a largura da frente e a profundidade do perfil -> de frente e de lado a silhueta bate pixel a pixel; nas diagonais fica arredondada
let CAB_REF_F = 9, CAB_REF_L = 28, CAB_FRENTE = [[5,12],[3,14],[2,15],[2,15],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[1,16],[2,15],[3,14],[4,13],[5,12],[6,11]], CAB_LADO = [[24,31],[22,33],[21,34],[21,34],[20,35],[20,35],[20,35],[20,35],[20,35],[20,35],[20,35],[20,35],[20,35],[20,35],[20,34],[20,33],[21,32],[22,32],[23,31],[24,31]];
const LINHA_H = .0282, CAB_BASE = .57 - 20 * .0282, CAB_PX = .02708;   // altura de uma linha de pixel no mundo (a câmera é inclinada) e largura de um pixel
function cabecaGeo(n = 3.2, seg = 36) { const rings = [], N = CAB_FRENTE.length;
  const ring = (y, f, l) => ({ y, wx: (f[1] - f[0] + 1) / 2 * CAB_PX, xc: ((f[0] + f[1] + 1) / 2 - CAB_REF_F) * CAB_PX, wz: (l[1] - l[0] + 1) / 2 * CAB_PX, zc: ((l[0] + l[1] + 1) / 2 - CAB_REF_L) * CAB_PX });
  const yR = r => CAB_BASE + (N - r - .5) * LINHA_H, topo = ring(CAB_BASE + N * LINHA_H, CAB_FRENTE[0], CAB_LADO[0]), base = ring(CAB_BASE, CAB_FRENTE[N - 1], CAB_LADO[N - 1]); for (const q of [topo, base]) { q.wx *= .8; q.wz *= .8; }
  rings.push(topo); for (let r = 0; r < N; r++) rings.push(ring(yR(r), CAB_FRENTE[r], CAB_LADO[r])); rings.push(base);
  const pos = [], idx = [], K = rings.length; pos.push(0, topo.y + .004, topo.zc);
  for (const q of rings) for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); pos.push(q.xc + q.wx * Math.sign(c) * Math.abs(c) ** (2 / n), q.y, q.zc + q.wz * Math.sign(sn) * Math.abs(sn) ** (2 / n)); }
  pos.push(0, base.y - .004, base.zc); const top = 0, bot = 1 + K * seg;
  for (let i = 0; i < seg; i++) { const i2 = (i + 1) % seg; idx.push(top, 1 + i2, 1 + i); idx.push(bot, 1 + (K - 1) * seg + i, 1 + (K - 1) * seg + i2); }
  for (let j = 0; j < K - 1; j++) for (let i = 0; i < seg; i++) { const i2 = (i + 1) % seg, a = 1 + j * seg + i, b = 1 + j * seg + i2, c = 1 + (j + 1) * seg + i, d = 1 + (j + 1) * seg + i2; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
pc('Pelve', 0, quadril, caixa(.34, .17, .23), 'calca', 0, -.02, 0);
pc('Cintura', 0, tronco, caixa(.39, .2, .23), 'camisa', 0, .06, 0);   // 1 px a mais na frente (barriga)
pc('Tronco', 0, tronco, caixa(.44, .38, .25), 'camisa', 0, .34, 0);   // 1 px a mais na frente (peito): de perfil o peito sai um pouco da linha dos ombros, como o dono pintou
pc('Ombros', 0, tronco, caixa(.53, .13, .24), 'camisa', 0, .48, 0);
pc('Pescoço', 0, pescoco, caixa(.12, .09, .12), 'pele', 0, .02, 0);
const cabeca = osso(pescoco, 0, .05, 0); cabecaRef = cabeca; cabeca.scale.setScalar(CABECA_ESC);
pc('Crânio', 0, cabeca, cabecaGeo(), 'pele', 0, 0, 0); partes[partes.length - 1].plano = 2;   // cor lisa, como no desenho do dono
const ORELHAS = []; for (const s of [-1, 1]) { pc('Orelha', s, cabeca, esf(1), 'pele', s * .2255, .262, -.027, [.015, .04, .04]); const pr = partes[partes.length - 1]; pr.plano = 1; ORELHAS.push([s, pr.mesh]); }
if (COM_CABELO) pc('Cabelo', 0, cabeca, esf(.252), 'cabelo', 0, .3, -.045, [.99, .98, .98]);   // cobre o alto e a nuca; a testa fica à mostra
if (COM_BARBA) pc('Barba', 0, cabeca, esf(.23), 'cabelo', 0, .045, .07, [.9, .36, .8]);
const lados = {};
for (const s of [-1, 1]) {
  const ombro = osso(tronco, s * .265, .45, 0), cotovelo = osso(ombro, 0, -.29, 0), pulso = osso(cotovelo, 0, -.24, 0);
  pc('Deltoide', s, ombro, esf(.1), 'camisa', 0, 0, 0);
  pc('Manga', s, ombro, new T.CylinderGeometry(.088, .084, .17, 14), 'camisa', 0, -.1, 0);
  pc('Braço', s, ombro, cap(.07, .12), 'pele', 0, -.2, 0);
  pc('Cotovelo', s, cotovelo, esf(.066), 'pele', 0, 0, 0); pc('Antebraço', s, cotovelo, cap(.066, .12), 'pele', 0, -.125, 0);
  pc('Punho', s, pulso, esf(.07), 'pele', 0, -.045, .005, [1, 1.05, 1.05]);
  const quad = osso(quadril, s * .105, -.03, 0), joelho = osso(quad, 0, -.27, 0), tornozelo = osso(joelho, 0, -.26, 0);
  pc('Coxa', s, quad, cap(.098, .13), 'calca', 0, -.14, 0); pc('Joelho', s, joelho, esf(.09), 'calca', 0, 0, 0);
  pc('Canela', s, joelho, cap(.09, .12), 'calca', 0, -.13, 0); pc('Pé', s, tornozelo, caixa(.12, .07, .23), 'sapato', 0, -.015, .05);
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
for (const p of partes) { lumM.set(p, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide })); idM.set(p, new T.MeshBasicMaterial({ color: new T.Color(p.id / 255, 0, 0), side: T.DoubleSide })); }
function leitura() { const c = document.createElement('canvas'); c.width = FW; c.height = FH; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, FW, FH).data; }
const profM = new T.ShaderMaterial({ vertexShader: 'varying float vZ; void main(){ vec4 m = modelViewMatrix * vec4(position,1.0); vZ = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(vec3(clamp((vZ - 5.0) / 2.0, 0.0, 1.0)), 1.0); }' });   // profundidade em 0..1 (5 a 7 m da câmera)
let REGRA_THR = .06;   // metros: acima disso, uma peça está bem na frente da outra e a linha é desenhada mesmo sendo da mesma cor
let REGRA_SEMLINHA = 5;   // 0 = linha entre todas as peças; 1.. = sem linha dentro do ombro (aprendido com as edições do dono)
const GRUPOS_OMBRO = [[], ['Deltoide', 'Manga', 'Ombros'], ['Deltoide', 'Manga', 'Ombros', 'Tronco'], ['Deltoide', 'Manga', 'Ombros', 'Tronco', 'Cintura'], ['Deltoide', 'Manga', 'Ombros'], ['Deltoide', 'Manga', 'Ombros']];   // 5 = o 1, mas só fora do perfil (de lado o braço fica na frente do tronco e a linha separa os dois, como o dono deixou)
const semLinha = (a, n, dz) => { if (partes[a - 1].nome === 'Orelha' || partes[n - 1].nome === 'Orelha' || partes[a - 1].nome === 'Crânio' || partes[n - 1].nome === 'Crânio') return partes[a - 1].cls === partes[n - 1].cls; const g = GRUPOS_OMBRO[REGRA_SEMLINHA]; if (!g.length) return false; const pa = partes[a - 1], pn = partes[n - 1]; if (!(pa.cls === pn.cls && g.includes(pa.nome) && g.includes(pn.nome))) return false; if (REGRA_SEMLINHA === 5) return Math.abs(Math.sin(raiz.rotation.y)) < .9; return REGRA_SEMLINHA === 4 ? dz <= REGRA_THR : true; };
function pixelArt() {   // dois passes (brilho e identidade da peça) -> cor da paleta + contorno
  luz.visible = true; for (const p of partes) p.mesh.material = lumM.get(p); rd.render(cena, cam); const L = leitura();
  luz.visible = false; for (const p of partes) p.mesh.material = idM.get(p); rd.render(cena, cam); const I = leitura();
  let Dp = null; if (REGRA_SEMLINHA === 4) { cena.overrideMaterial = profM; rd.render(cena, cam); Dp = leitura(); cena.overrideMaterial = null; }
  const out = new Uint8ClampedArray(FW * FH * 4), id = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH) ? 0 : (I[(y * FW + x) * 4 + 3] ? Math.round(I[(y * FW + x) * 4]) : 0);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const a = id(x, y); if (!a) continue; const cl = partes[a - 1].cls, i = (y * FW + x) * 4;
    const v = (L[i] + L[i + 1] + L[i + 2]) / 3 / 255, k = TONS === 2 ? (v < .38 ? 1 : 2) : TONS === 3 ? (v < .42 ? 1 : v < .7 ? 2 : 3) : (v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3);
    let col = hex(PAL[cl][partes[a - 1].plano ?? k]); const nb = [id(x - 1, y), id(x + 1, y), id(x, y - 1), id(x, y + 1)];
    if (nb.some(n => n === 0)) col = hex(CONTORNO[cl]); else { const dd = Dp ? Dp[i] / 255 * 2 : 0, pos = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]; if (nb.some((n, q) => n !== a && n > a && !semLinha(a, n, Dp ? Math.abs(Dp[(pos[q][1] * FW + pos[q][0]) * 4] / 255 * 2 - dd) : 0))) col = hex(LINHA[cl]); }
    out.set([col[0], col[1], col[2], 255], i);
  }
  return out;
}
// Aproxima os cotovelos do corpo: gira os ombros para dentro (graus), depois de qualquer pose. Chame depois de poseMixamo(...).
const BRACO_DENTRO = GER.bracoDentro ?? 9, _qb = new T.Quaternion(), _ez = new T.Vector3(0, 0, 1);
function ajustaBracos() { for (const s of [-1, 1]) lados[s].ombro.quaternion.premultiply(_qb.setFromAxisAngle(_ez, -s * BRACO_DENTRO * Math.PI / 180)); }

// Atualiza a cabeça com os dados do modelador da cabeça: { frente:[[c0,c1],...], lado:[[c0,c1],...], refF, refL, orelha:{x,y,z,rx,ry,rz} (metros, quadro da cabeça) }
function aplicaCabeca(c) { CAB_FRENTE = c.frente; CAB_LADO = c.lado; CAB_REF_F = c.refF; CAB_REF_L = c.refL; const cr = partes.find(p => p.nome === 'Crânio').mesh; cr.geometry.dispose(); cr.geometry = cabecaGeo();
  if (c.orelha) for (const [sg, m] of ORELHAS) { m.position.set(sg * c.orelha.x, c.orelha.y, c.orelha.z); m.scale.set(c.orelha.rx, c.orelha.ry, c.orelha.rz); } }
