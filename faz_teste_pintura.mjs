// Gera animacao3d/teste_pintura.html: TESTE de "pintar sobre o pixel e levar a pintura para todas as direções e quadros".
// Cada pixel pintado vira um ponto 3D preso ao osso mais próximo (projetado pela câmera da vista em que foi pintado); depois todo quadro desenha esses pontos.
import fs from 'node:fs'; import { lePng } from './pintura/le_png.mjs';
const NOMES = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], PINT = {}; for (const n of NOMES) { const f = 'pintura/pintado_' + n + '.png'; if (fs.existsSync(f)) PINT[n] = lePng(f).rgba.toString('base64'); }
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const bruto = ['animacao3d/boneco_orig.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/jab_cross.js', 'animacao3d/mixamo/luta.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/correr.js'].map(L).join('\n');
const drv = `
function resetaOssos(){ for (const s of [-1,1]) for (const n of ['ombro','cotovelo','quad','joelho','tornozelo']) lados[s][n].quaternion.identity(); quadril.quaternion.identity(); tronco.quaternion.identity(); pescoco.quaternion.identity(); }
function pousa(){ quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new THREE.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
{ const d = 6, EL = Math.atan(.5); cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const o = new THREE.Vector3(0,0,0).project(cam);
const CL = { andar: [MIXAMO_ANDAR, 'loop'], correr: [MIXAMO_CORRER, 'loop'], luta: [MIXAMO_LUTA, 'loop'], jab: [MIXAMO_JAB_CROSS, 'uma'] };
const splats = [], malhas = partes.map(p => p.mesh), branco = new THREE.MeshBasicMaterial({ color: 0xffffff }), ponto3d = new THREE.BoxGeometry(.034, .034, .034), rc = new THREE.Raycaster();
function pose(ang, p, t){ resetaOssos(); quadril.position.y = H0;
  if (p === 'parado') { quadril.position.y = H0 + .004 * Math.sin(t * 2); }
  else { const [c, m] = CL[p], n = c.frames.length; let f = t * c.fps; f = m === 'loop' ? f % n : Math.min(n - 1, f); poseMixamo(c, f); }
  for (const s of [-1,1]) lados[s].ombro.position.x = s * (p === 'parado' ? .232 : .265); if (p !== 'parado') ajustaBracos(); pousa(); raiz.rotation.y = ang*Math.PI/180; raiz.updateMatrixWorld(true); }
function quadro(ang, p, t, comPintura, destaque){
  pose(ang, p, t); splats.forEach(s => s.mesh.visible = false); const base = pixelArt();
  if (!comPintura || !splats.length) return base;
  let alguma = false; splats.forEach(s => { s.mesh.visible = (s.ang === ang); if (s.mesh.visible) alguma = true; }); if (!alguma) return base; const old = partes.map(q => q.mesh.material); partes.forEach(q => q.mesh.material = branco); luz.visible = false; rd.render(cena, cam); const S = leitura(); partes.forEach((q, i) => q.mesh.material = old[i]);
  const out = Uint8ClampedArray.from(base); for (let i = 0; i < FW * FH * 4; i += 4) { if (S[i + 3] && !(S[i] === 255 && S[i + 1] === 255 && S[i + 2] === 255)) { if (S[i] === 255 && S[i + 1] === 0 && S[i + 2] === 254) { if (destaque) out.set([255, 255, 0, 255], i); else out.set([0, 0, 0, 0], i); } else if (destaque) out.set([255, 0, 255, 255], i); else out.set([S[i], S[i + 1], S[i + 2], 255], i); } }
  return out; }
function ndc(x, y){ return new THREE.Vector2((x + .5) / FW * 2 - 1, 1 - (y + .5) / FH * 2); }
function acerta(x, y){ rc.setFromCamera(ndc(x, y), cam); const h = rc.intersectObjects(malhas, false)[0]; return h ? { h, ray: rc.ray.clone() } : null; }
// converte os pixels que mudaram (editado x base, vista S parado) em pontos presos aos ossos
function aplicaEdicao(ang, base, ed){
  pose(ang, 'parado', 0); raiz.updateMatrixWorld(true); let n = 0, semAcerto = 0, apagados = 0;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const i = (y * FW + x) * 4; if (ed[i] === base[i] && ed[i + 1] === base[i + 1] && ed[i + 2] === base[i + 2] && ed[i + 3] === base[i + 3]) continue; const apaga = !ed[i + 3]; if (apaga && !base[i + 3]) continue;
    let a = acerta(x, y), t; if (a) t = a.h.distance; else { let melhor = 1e9; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const d = dx * dx + dy * dy; if (d >= melhor || (!dx && !dy)) continue; const b = acerta(x + dx, y + dy); if (b) { melhor = d; t = b.h.distance; a = b; } } if (!a) { semAcerto++; continue; } }
    rc.setFromCamera(ndc(x, y), cam); const P = rc.ray.at(apaga ? t - .03 : t, new THREE.Vector3()), osso = a.h.object.parent, loc = osso.worldToLocal(P.clone());
    const m = new THREE.Mesh(ponto3d, new THREE.MeshBasicMaterial({ color: apaga ? new THREE.Color(1, 0, 254 / 255) : new THREE.Color(ed[i] / 255, ed[i + 1] / 255, ed[i + 2] / 255) })); m.position.copy(loc); osso.add(m); splats.push({ mesh: m, ang }); n++; if (apaga) apagados++; }
  return { pontos: n, semAcerto, apagados }; }
window.E = { regra(n, thr){ REGRA_SEMLINHA = n; if (thr !== undefined) REGRA_THR = thr; }, FW, FH, PIX: (o.x+1)/2*FW, PIY: (1-o.y)/2*FH, quadro, aplicaEdicao, limpa(){ splats.forEach(s => s.mesh.parent.remove(s.mesh)); splats.length = 0; }, n: () => splats.length, dur(p){ if (p === 'parado') return 1; const [c] = CL[p]; return c.frames.length / c.fps; } };
`;
fs.writeFileSync('animacao3d/teste_pintura.js', '// GERADO por faz_teste_pintura.mjs\n(function(){\nconst MODELO_BONECO = {};\n' + bruto + '\n' + drv + '\n})();\n');
fs.writeFileSync('animacao3d/pintura_dados.js', '// GERADO por faz_teste_pintura.mjs: as pinturas do dono (RGBA base64, 88x88), uma por direcao\nconst PINT = ' + JSON.stringify(PINT) + ';\n');
console.log('ok: ' + Object.keys(PINT).join(' ') + ' pintadas');
