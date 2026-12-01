// Gera animacao3d/sprites_motor.js: boneco (formas simples) + Mixamo + pintura do dono (por direção) + cabeça separada (âncora + rotação do pescoço).
// O motor devolve cada quadro como pixels 2D; sprites_gera.html monta as folhas de sprites.
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const DEITAR = process.argv[2] === 'deitar';   // variante só com a animação de deitar na cama (usada por faz_deitar.mjs)
const CARRO = process.argv[2] === 'carro';   // variante para o carro: quadro maior (320x224), câmera com proporção do quadro, clipes de entrar/sair e deslocamento do personagem junto do carro
let bruto = ['animacao3d/boneco_orig.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/jab_cross.js', 'animacao3d/mixamo/dying.js', 'animacao3d/mixamo/luta.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/correr.js', 'animacao3d/mixamo/idle.js', 'animacao3d/mixamo/dano.js'].map(L).join('\n');
if (DEITAR) bruto = bruto + '\n' + L('animacao3d/mixamo/deitar.js');
const CELULAR = process.argv[2] === 'celular';   // variante só com a animação do celular (usada por faz_celular.mjs)
if (CELULAR) bruto = bruto + '\n' + L('animacao3d/mixamo/celular.js');
const GRITO = process.argv[2] === 'grito';   // variante só com o motorista gritando (usada por faz_grito.mjs)
if (GRITO) bruto = bruto + '\n' + L('animacao3d/mixamo/grito.js');
if (CARRO) {
  bruto = bruto + '\n' + L('animacao3d/mixamo/entrar.js') + '\n' + L('animacao3d/mixamo/sair.js');
  const a1 = 'const FW = Math.ceil(ALTURA_PX * 1.3 / 8) * 8, FH = FW;', a2 = 'new T.OrthographicCamera(-viewH / 2, viewH / 2, viewH / 2, -viewH / 2, .1, 20)';
  if (!bruto.includes(a1) || !bruto.includes(a2)) throw new Error('boneco_orig mudou');
  bruto = bruto.replace(a1, 'const FW = 320, FH = 224;').replace(a2, 'new T.OrthographicCamera(-FW / PPM / 2, FW / PPM / 2, FH / PPM / 2, -FH / PPM / 2, .1, 20)');
}
let drv = `
function resetaOssos(){ for (const s of [-1,1]) for (const n of ['ombro','cotovelo','quad','joelho','tornozelo']) lados[s][n].quaternion.identity(); quadril.quaternion.identity(); tronco.quaternion.identity(); pescoco.quaternion.identity(); }
function pousa(){ quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new THREE.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
{ const d = 6, EL = Math.atan(.5); cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const o = new THREE.Vector3(0,0,0).project(cam);
const CL = { grito: typeof MIXAMO_GRITO !== 'undefined' ? [MIXAMO_GRITO, 'uma'] : undefined, celular: typeof MIXAMO_CELULAR !== 'undefined' ? [MIXAMO_CELULAR, 'uma'] : undefined, deitar: typeof MIXAMO_DEITAR !== 'undefined' ? [MIXAMO_DEITAR, 'uma'] : undefined, entrar: typeof MIXAMO_ENTRAR !== 'undefined' ? [MIXAMO_ENTRAR, 'uma'] : undefined, sair: typeof MIXAMO_SAIR !== 'undefined' ? [MIXAMO_SAIR, 'uma'] : undefined, andar: [MIXAMO_ANDAR, 'loop'], correr: [MIXAMO_CORRER, 'loop'], luta: [MIXAMO_LUTA, 'loop'], jab: [MIXAMO_JAB_CROSS, 'loop'], morrer: [MIXAMO_DYING, 'uma'], respira: [MIXAMO_IDLE, 'loop'], dano: [MIXAMO_DANO, 'uma'] };
const cabecaPartes = partes.filter(q => q.nome === 'Crânio' || q.nome === 'Orelha'), vv = new THREE.Vector3();
const splats = [], malhas = partes.map(p => p.mesh), branco = new THREE.MeshBasicMaterial({ color: 0xffffff }), ponto3d = new THREE.BoxGeometry(.034, .034, .034), rc = new THREE.Raycaster();
// CELULAR (só na variante do telefone): aparelho preso na mão direita, com a tela virada para o rosto. CEL: ate = segundos em que sai do bolso e volta
const CEL = { sai: 1.15, volta: 35.5, mistura: .5, y: -.37, z: .015 };
let fone = null, telaF = null;
if (typeof MIXAMO_CELULAR !== 'undefined') { PAL.fone = ['#101216', '#191c22', '#242830', '#333945']; CONTORNO.fone = '#07080b'; LINHA.fone = '#101216'; PAL.telaf = ['#5f9fc4', '#79bfe2', '#9fd8f2', '#c4ecfc']; CONTORNO.telaf = '#4d86a8'; LINHA.telaf = '#4d86a8';
  fone = pc('Celular', 0, lados[-1].cotovelo, caixa(.105, .19, .032), 'fone', 0, CEL.y, CEL.z); telaF = pc('TelaCelular', 0, lados[-1].cotovelo, caixa(.075, .15, .012), 'telaf', 0, CEL.y, CEL.z + .022);
  for (const p of partes.slice(-2)) { lumM.set(p, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })); idM.set(p, new THREE.MeshBasicMaterial({ color: new THREE.Color(p.id / 255, 0, 0), side: THREE.DoubleSide })); } fone.visible = telaF.visible = false; }
const ossosC = () => [quadril, tronco, pescoco, ...[-1, 1].flatMap(s => ['ombro', 'cotovelo', 'quad', 'joelho', 'tornozelo'].map(n => lados[s][n]))];
// u = segundos do clipe. No começo e no fim mistura com a pose de parado do jogo, para não dar pulo
function poseCelular(ang, u) {
  const [c] = CL.celular, dur = (c.frames.length - 1) / c.fps, k = suaveD(Math.min(u, dur - u) / CEL.mistura);
  resetaOssos(); raiz.position.set(0, 0, 0); quadril.position.y = H0; pose(0, 'respira', 0); raiz.rotation.y = 0; const A = ossosC().map(o => o.quaternion.clone()), xa = [-1, 1].map(s => lados[s].ombro.position.x);
  resetaOssos(); quadril.position.y = H0; poseMixamo(c, Math.min(c.frames.length - 1.001, u * c.fps)); for (const s of [-1, 1]) lados[s].ombro.position.x = s * .265; ajustaBracos();
  if (k < 1) { ossosC().forEach((o, i) => o.quaternion.slerpQuaternions(A[i], o.quaternion.clone(), k)); [-1, 1].forEach((s, i) => lados[s].ombro.position.x = xa[i] + (lados[s].ombro.position.x - xa[i]) * k); }
  pousa(); raiz.rotation.y = ang * Math.PI / 180; raiz.updateMatrixWorld(true);
  fone.visible = telaF.visible = u >= CEL.sai && u <= CEL.volta;
  if (fone.visible) { const q = lados[-1].cotovelo.getWorldQuaternion(new THREE.Quaternion()), frente = new THREE.Vector3(0, 0, 1).applyQuaternion(q), rosto = cabeca.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .28, 0)).sub(fone.getWorldPosition(new THREE.Vector3())); telaF.position.z = CEL.z + (frente.dot(rosto) >= 0 ? .022 : -.022); raiz.updateMatrixWorld(true); }
}
// "respira": usa só o MOVIMENTO do Idle do Mixamo (rotação de cada osso em relação ao 1º quadro) em cima da pose reta de sempre, sem herdar a postura torta do clipe
const OSSOS_R = [['quadril', null, 'quadril'], ['tronco', 'quadril', 'peito'], ['pescoco', 'tronco', 'cabeca']];
for (const s of [-1, 1]) { const e = s > 0 ? 'E' : 'D'; OSSOS_R.push([lados[s].ombro, 'tronco', 'ombro' + e], [lados[s].cotovelo, lados[s].ombro, 'cot' + e], [lados[s].quad, 'quadril', 'coxa' + e], [lados[s].joelho, lados[s].quad, 'joe' + e]); }
const R_BASE = (() => { resetaOssos(); raiz.rotation.y = 0; raiz.updateMatrixWorld(true); const o = new Map(); for (const [b] of OSSOS_R) { const ob = typeof b === 'string' ? ({ quadril, tronco, pescoco })[b] : b; o.set(ob, ob.getWorldQuaternion(new THREE.Quaternion())); } return o; })();
// quanto do movimento do Breathing Idle cada osso recebe: peito, ombros, braços e cabeça; quadril e pernas ficam parados (senão o corpo balança)
const ABRE_X = .25, ABRE_GRAUS = 8;   // afastamento dos braços no parado (ombro mais para fora e braço aberto alguns graus)
const ANT_FRENTE = 20, ANT_DENTRO = 12;   // antebraço do parado: graus para a frente e para dentro (só do cotovelo até a mão)
const FORCA = { peito: 1.3, cabeca: 1, ombro: 1, cot: 1 };
function poseRespira(c, f) { const n = c.q.length, i = Math.floor(f) % n, t = f - Math.floor(f), alvo = new Map(); resetaOssos(); raiz.rotation.y = 0;
  const get = b => typeof b === 'string' ? ({ quadril, tronco, pescoco })[b] : b;
  for (const [b, pai, k] of OSSOS_R) { const ob = get(b), q0 = new THREE.Quaternion(...c.q[0][k]), qi = new THREE.Quaternion(...c.q[i][k]).slerp(new THREE.Quaternion(...c.q[(i + 1) % n][k]), t);
    let delta = qi.multiply(q0.invert()); delta = new THREE.Quaternion().slerp(delta, (FORCA[k.replace(/[ED]$/, '')] ?? 0));   // cada osso recebe uma parte do movimento do Breathing Idle (1 = o original)
    const w = delta.multiply(R_BASE.get(ob)); alvo.set(ob, w);
    const pw = pai ? alvo.get(get(pai)) : new THREE.Quaternion(); ob.quaternion.copy(pw.clone().invert().multiply(w)); }
  raiz.updateMatrixWorld(true); }
// ENTRAR/SAIR do carro (Mixamo). Quadro do carro: frente = +z, lado do motorista (esquerda) = +x. Entrar: o clipe começa fora do carro, do lado do motorista, e termina sentado virado 95° (frente do carro = +x do clipe); Sair: começa sentado olhando +z do clipe e sai pelo lado +x.
const CFG = { ax: .58, az: .35, piso: .2, portaIni: .66, sairPorta: 1.0 };   // ax, az: onde fica o quadril sentado, em metros no quadro do carro; piso: altura do assento sobre o chão; a página pode mudar
const _hips = (c, f) => { const n = c.frames.length, i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), t = f - Math.floor(f), a = c.frames[i].quadril, b = c.frames[j].quadril; return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t); };
function raizCarro(p, t) {
  const ent = p === 'entrar', [c] = CL[p], f = Math.min(c.frames.length - 1, t * c.fps), h = _hips(c, f), h0 = c.frames[0].quadril, hf = c.frames[c.frames.length - 1].quadril, dx = h[0] - h0[0], dz = h[2] - h0[2];
  const dc = ent ? [-dz, dx] : [dx, dz], fim = ent ? [-(hf[2] - h0[2]), hf[0] - h0[0]] : [0, 0];
  return [CFG.ax - fim[0] + dc[0], CFG.az - fim[1] + dc[1]];
}
function posCarro(ang, p, t) {
  const ent = p === 'entrar', [c] = CL[p], f = Math.min(c.frames.length - 1, t * c.fps), h = _hips(c, f), h0 = c.frames[0].quadril, hf = c.frames[c.frames.length - 1].quadril, dx = h[0] - h0[0], dz = h[2] - h0[2];
  const dc = ent ? [-dz, dx] : [dx, dz], fim = ent ? [-(hf[2] - h0[2]), hf[0] - h0[0]] : [0, 0];
  const cx = CFG.ax - fim[0] + dc[0], cz = CFG.az - fim[1] + dc[1], a = ang * Math.PI / 180;
  raiz.rotation.y = a + (ent ? -Math.PI / 2 : 0);
  raiz.position.x = cx * Math.cos(a) + cz * Math.sin(a); raiz.position.z = -cx * Math.sin(a) + cz * Math.cos(a);
  const u = ent ? Math.max(0, Math.min(1, (dz - CFG.portaIni) / ((hf[2] - h0[2]) - CFG.portaIni))) : Math.max(0, Math.min(1, 1 - dx / CFG.sairPorta));
  raiz.position.y = CFG.piso * u;
}
// DEITAR na cama (Mixamo "Lying Down"): u = 0..1. Começa em pé ao lado da cama, de costas para ela; senta na beirada; vira 90° subindo as pernas; deita de costas com a cabeça para a cabeceira.
// A direção (ang) é a final: para onde ficam os PÉS. A origem é o ponto do chão de onde o quadril começa a deslizar para a cabeceira.
//   ini/fim: trecho usado do clipe (quadros); emPe: fração do tempo para sentar; gira0/gira1: quadros em que vira; lado: quanto senta para o lado da beirada (m);
//   frente: em pé fica mais à frente (m); alto: quanto o corpo deitado sobe para ficar em cima do colchão (m)
const DEIT = { ini: 26, fim: 135, emPe: .26, gira0: 32, gira1: 70, lado: .74, frente: .24, alto: .04 };
const suaveD = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ossosD = () => [quadril, tronco, pescoco, ...[-1, 1].flatMap(s => ['ombro', 'cotovelo', 'quad', 'joelho', 'tornozelo'].map(n => lados[s][n]))];
const roda = (a, x, z) => { const r = a * Math.PI / 180; return [x * Math.cos(r) + z * Math.sin(r), -x * Math.sin(r) + z * Math.cos(r)]; };
const ladoD = ang => ang >= 0 ? -90 : 90;   // de que lado da cama senta (o da frente): depende de para onde a cama aponta
function centroDeitar(ang) { const a = roda(ang, 0, -.3), b = roda(ang + ladoD(ang), 0, DEIT.lado * .55); return [a[0] + b[0], a[1] + b[1] + .25]; }   // centro do movimento: tirado da posição para o corpo caber no quadro
function sentado(f) { const [c] = CL.deitar; poseMixamo(c, DEIT.ini); const yRef = quadril.position.y; if (f !== DEIT.ini) poseMixamo(c, f); quadril.position.y = yRef + (c.frames[Math.floor(f)].quadril[1] - c.frames[DEIT.ini].quadril[1]); for (const s of [-1, 1]) lados[s].ombro.position.x = s * .265; ajustaBracos(); }
function poseDeitar(ang, u) {
  const [c] = CL.deitar, ld = ladoD(ang), dentro = roda(ang + ld, 0, DEIT.lado), C = centroDeitar(ang); raiz.position.set(0, 0, 0); raiz.rotation.y = 0;
  if (u < DEIT.emPe) { const k = suaveD(u / DEIT.emPe);
    resetaOssos(); quadril.position.y = H0; pose(0, 'respira', 0); raiz.rotation.y = 0; const A = ossosD().map(o => o.quaternion.clone()), ya = quadril.position.y, xa = [-1, 1].map(s => lados[s].ombro.position.x);
    resetaOssos(); sentado(DEIT.ini); ossosD().forEach((o, i) => o.quaternion.slerpQuaternions(A[i], o.quaternion.clone(), k)); quadril.position.y = ya + (quadril.position.y - ya) * k; [-1, 1].forEach((s, i) => lados[s].ombro.position.x = xa[i] + (lados[s].ombro.position.x - xa[i]) * k);
    const fr = roda(ang + ld, 0, DEIT.frente * (1 - k)); raiz.rotation.y = (ang + ld) * Math.PI / 180; raiz.position.set(dentro[0] + fr[0] - C[0], 0, dentro[1] + fr[1] - C[1]); }
  else { const w = (u - DEIT.emPe) / (1 - DEIT.emPe), f = Math.round(DEIT.ini + (DEIT.fim - DEIT.ini) * w); resetaOssos(); sentado(f);
    const v = suaveD((f - DEIT.gira0) / (DEIT.gira1 - DEIT.gira0)), h0 = c.frames[DEIT.ini].quadril, h = c.frames[f].quadril, desl = roda(ang, h[0] - h0[0], h[2] - h0[2]);
    raiz.rotation.y = (ang + ld * (1 - v)) * Math.PI / 180; raiz.position.set(desl[0] + dentro[0] * (1 - v) - C[0], DEIT.alto * v, desl[1] + dentro[1] * (1 - v) - C[1]); }
  raiz.updateMatrixWorld(true);
}
function pose(ang, p, t){ if (p === 'deitar') return poseDeitar(ang, t); if (p === 'celular') return poseCelular(ang, t); if (fone) fone.visible = telaF.visible = false; resetaOssos(); raiz.position.set(0, 0, 0); quadril.position.y = H0;
  if (p === 'parado') { quadril.position.y = H0 + .004 * Math.sin(t * 2); }
  else if (p === 'respira') poseRespira(CL[p][0], t * CL[p][0].fps);
  else { const [c, m] = CL[p], n = c.frames.length; let f = t * c.fps; f = m === 'loop' ? f % n : Math.min(n - 1, f); poseMixamo(c, f); }
  for (const s of [-1,1]) lados[s].ombro.position.x = s * (p === 'parado' || p === 'respira' ? .232 : .265); if (p !== 'parado' && p !== 'respira') ajustaBracos();
  if (p === 'respira') for (const s of [-1,1]) { lados[s].ombro.position.x = s * ABRE_X; lados[s].ombro.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * ABRE_GRAUS * Math.PI / 180)); } /* só no parado respirando: braços um pouco afastados do corpo */
  if (p === 'respira') for (const s of [-1,1]) { const c = lados[s].cotovelo; c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -s * ANT_DENTRO * Math.PI / 180)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ANT_FRENTE * Math.PI / 180)); } /* antebraço: mão mais perto do corpo e um pouco à frente (o braço, do ombro ao cotovelo, não muda) */ pousa(); if (p === 'entrar' || p === 'sair') posCarro(ang, p, t); else raiz.rotation.y = ang*Math.PI/180; raiz.updateMatrixWorld(true); }
const Q0 = (() => { resetaOssos(); raiz.rotation.y = 0; raiz.updateMatrixWorld(true); return cabeca.getWorldQuaternion(new THREE.Quaternion()).clone(); })(), qq = new THREE.Quaternion();
function giroCabeca(){ cabeca.getWorldQuaternion(qq); qq.multiply(Q0.clone().invert()); const e = new THREE.Matrix4().makeRotationFromQuaternion(qq).elements, M = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M.push(e[c * 4 + r]); return M; }
function ancora(){ cabeca.getWorldPosition(vv); vv.project(cam); return [(vv.x + 1) / 2 * FW, (1 - vv.y) / 2 * FH]; }
function sobCabeca(m){ for (let o2 = m; o2; o2 = o2.parent) if (o2 === cabeca) return true; return false; }
// corpo (com a pintura do dono) SEM a cabeça; devolve também a âncora e a rotação da cabeça
function quadro(ang, p, t){
  pose(ang, p, t); cabecaPartes.forEach(q => q.mesh.visible = false); splats.forEach(s => s.mesh.visible = false);
  const base = pixelArt(); let out = base, alguma = false; splats.forEach(s => { s.mesh.visible = (s.ang === ang) && !s.cab; if (s.mesh.visible) alguma = true; });
  if (alguma) { const old = partes.map(q => q.mesh.material); partes.forEach(q => q.mesh.material = branco); luz.visible = false; rd.render(cena, cam); const S = leitura(); partes.forEach((q, i) => q.mesh.material = old[i]);
    out = Uint8ClampedArray.from(base); for (let i = 0; i < FW * FH * 4; i += 4) { if (S[i + 3] && !(S[i] === 255 && S[i + 1] === 255 && S[i + 2] === 255)) { if (S[i] === 255 && S[i + 1] === 0 && S[i + 2] === 254) out.set([0, 0, 0, 0], i); else out.set([S[i], S[i + 1], S[i + 2], 255], i); } } }
  cabecaPartes.forEach(q => q.mesh.visible = true); splats.forEach(s => s.mesh.visible = false);
  // profundidade do corpo (sem a cabeça) para a cabeça poder ficar ATRÁS do corpo quando ele está mais perto da câmera
  cabecaPartes.forEach(q => q.mesh.visible = false); cena.overrideMaterial = profM; const vis = luz.visible; rd.render(cena, cam); const DD = leitura(); cena.overrideMaterial = null; luz.visible = vis; cabecaPartes.forEach(q => q.mesh.visible = true);
  const dep = new Float32Array(FW * FH); for (let i = 0; i < FW * FH; i++) dep[i] = DD[i * 4 + 3] ? 5 + DD[i * 4] / 255 * 2 : 1e9;
  cabeca.getWorldPosition(vv); const dp = -vv.clone().applyMatrix4(cam.matrixWorldInverse).z;
  const [ax, ay] = ancora(); return { px: out, ax, ay, M: giroCabeca(), dep, dp };
}
function ndc(x, y){ return new THREE.Vector2((x + .5) / FW * 2 - 1, 1 - (y + .5) / FH * 2); }
function acerta(x, y){ rc.setFromCamera(ndc(x, y), cam); const h = rc.intersectObjects(malhas, false)[0]; return h ? { h, ray: rc.ray.clone() } : null; }
function bodyBase(ang){ pose(ang, 'parado', 0); splats.forEach(s => s.mesh.visible = false); return pixelArt(); }
function aplicaEdicao(ang, ed){
  const base = bodyBase(ang); pose(ang, 'parado', 0); raiz.updateMatrixWorld(true); let n = 0;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const i = (y * FW + x) * 4; if (ed[i] === base[i] && ed[i + 1] === base[i + 1] && ed[i + 2] === base[i + 2] && ed[i + 3] === base[i + 3]) continue; const apaga = !ed[i + 3]; if (apaga && !base[i + 3]) continue;
    let a = acerta(x, y), t; if (a) t = a.h.distance; else { let melhor = 1e9; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const d = dx * dx + dy * dy; if (d >= melhor || (!dx && !dy)) continue; const b = acerta(x + dx, y + dy); if (b) { melhor = d; t = b.h.distance; a = b; } } if (!a) continue; }
    rc.setFromCamera(ndc(x, y), cam); const P = rc.ray.at(apaga ? t - .03 : t, new THREE.Vector3()), osso = a.h.object.parent, loc = osso.worldToLocal(P.clone());
    const m = new THREE.Mesh(ponto3d, new THREE.MeshBasicMaterial({ color: apaga ? new THREE.Color(1, 0, 254 / 255) : new THREE.Color(ed[i] / 255, ed[i + 1] / 255, ed[i + 2] / 255) })); m.position.copy(loc); osso.add(m); splats.push({ mesh: m, ang, cab: sobCabeca(osso) }); n++; }
  return n; }
window.E = { malhas(ang, p, t) { pose(ang, p, t); raiz.updateMatrixWorld(true); return partes.map(q => q.mesh); }, centro(ang) { const C = centroDeitar(ang); return [C[0] * PPM, C[1] * Math.sin(Math.atan(.5)) * PPM]; }, DEIT, raiz: raizCarro, CFG, base: bodyBase, FW, FH, mpp: 1 / PPM, PIX: (o.x+1)/2*FW, PIY: (1-o.y)/2*FH, quadro, aplicaEdicao, n: () => splats.length, dur(p){ if (p === 'parado') return 1; const [c] = CL[p]; return c.frames.length / c.fps; }, nFrames(p){ return p === 'parado' ? 1 : CL[p][0].frames.length; }, fps: 30, tipo(p){ return p === 'parado' ? 'loop' : CL[p][1]; } };
`;
fs.writeFileSync(GRITO ? 'animacao3d/sprites_motor_grito.js' : CELULAR ? 'animacao3d/sprites_motor_celular.js' : DEITAR ? 'animacao3d/sprites_motor_deitar.js' : CARRO ? 'animacao3d/sprites_motor_carro.js' : 'animacao3d/sprites_motor.js', '// GERADO por faz_sprites.mjs\n(function(){\nconst MODELO_BONECO = {};\n' + bruto + '\n' + drv + '\n})();\n');
console.log('ok');
