// ---- cola entre o jogo (mundo.html) e o boneco 3D: substitui o desenho do personagem do jogador ----
const EL_ISO = Math.atan(.5);   // visão isométrica 2:1 do jogo
{ const d = 6; cam.position.set(0, .88 + Math.sin(EL_ISO) * d, Math.cos(EL_ISO) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const _o = new T.Vector3(0, 0, 0).project(cam), PIX = (_o.x + 1) / 2 * FW, PIY = (1 - _o.y) / 2 * FH;   // onde fica o chão (0,0,0) dentro do quadro
const ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 };
const V_ANDAR = 1.6, V_CORRER = 4.2, TEMPO_ANDAR = 1.5, TEMPO_CORRER = 1.2;   // TEMPO_*: quão rápido o ciclo toca em relação à velocidade do Mixamo (o jogo anda mais rápido que o ciclo original)
const fig = document.createElement('canvas'); fig.width = FW; fig.height = FH; const fc = fig.getContext('2d');
const OSSOS = () => [quadril, tronco, pescoco, ...[-1, 1].flatMap(s => ['ombro', 'cotovelo', 'quad', 'joelho', 'tornozelo'].map(n => lados[s][n]))];
const velClip = C => (C.frames[C.frames.length - 1].quadril[2] - C.frames[0].quadril[2]) / (C.frames.length - 1) * C.fps * H0 / C.frames[0].quadril[1];
function resetaOssos() { for (const o of OSSOS()) o.quaternion.identity(); }
function pousa() { quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new T.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
function poseParado(t) { quadril.position.y = H0 + .004 * Math.sin(t * 2); for (const s of [-1, 1]) { const L = lados[s]; L.cotovelo.rotation.x = -.35; L.ombro.rotation.z = s * .16; L.quad.rotation.z = s * .06; } }
let yawA = 0, vel = 0, modoAnt = 0, cicloF = 0, anim = null, luta = false, mistura = null, ultSnap = null, morrendo = null, ult = performance.now(), tempo = 0, querJab = false;
const iniciaMistura = () => { if (ultSnap) mistura = { snap: ultSnap, t: 0, dur: .25 }; };
addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat) querJab = true; });
function desenha3d(ctx, p, sx, sy) {
  const agora = performance.now(), dt = Math.max(0, Math.min(.05, (agora - ult) / 1000)); ult = agora; tempo += dt;
  const alvo = (ANG[p.dir] || 0) * Math.PI / 180; yawA += (((alvo - yawA + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 14); raiz.rotation.y = yawA;
  const morto = typeof J !== 'undefined' && J.morto;
  if (morto && !morrendo) { iniciaMistura(); morrendo = { f: 20 }; anim = null; luta = false; querJab = false; }
  if (!morto && morrendo) { iniciaMistura(); morrendo = null; }
  if (querJab) { querJab = false; if (!morto && !anim && !p.moving) { iniciaMistura(); luta = false; anim = { clip: MIXAMO_JAB_CROSS, f: 0, fim: MIXAMO_JAB_CROSS.frames.length - 1 }; } }
  if (p.moving && (anim || luta)) { if (anim) iniciaMistura(); anim = null; if (luta) { luta = false; iniciaMistura(); } }
  const vmax = p.moving && !morto ? (p.run ? V_CORRER : V_ANDAR) : 0; vel += (vmax - vel) * Math.min(1, dt * (vmax > vel ? 8 : 4.5));
  const modo = vel < .05 ? 0 : (p.run && vel > 2.6 ? 2 : 1);
  if (modo !== modoAnt && !anim && !luta) { if (modo && modoAnt) { iniciaMistura(); cicloF = cicloF / (modoAnt === 2 ? MIXAMO_CORRER : MIXAMO_ANDAR).frames.length * (modo === 2 ? MIXAMO_CORRER : MIXAMO_ANDAR).frames.length; } else if (modo) cicloF = 0; }
  modoAnt = modo;
  resetaOssos(); poseParado(tempo);
  if (morrendo) { morrendo.f = Math.min(150, morrendo.f + dt * MIXAMO_DYING.fps); poseMixamo(MIXAMO_DYING, morrendo.f); }
  else if (anim) { anim.f += dt * anim.clip.fps; if (anim.f >= anim.fim) { anim = null; luta = true; iniciaMistura(); } else poseMixamo(anim.clip, anim.f); }
  if (!morrendo && !anim && luta) { poseMixamo(MIXAMO_LUTA, (tempo * MIXAMO_LUTA.fps) % MIXAMO_LUTA.frames.length); }
  else if (!morrendo && !anim && modo) {
    const C = modo === 2 ? MIXAMO_CORRER : MIXAMO_ANDAR, v = velClip(C); cicloF = (cicloF + dt * C.fps * Math.min(2, vel / v * (modo === 2 ? TEMPO_CORRER : TEMPO_ANDAR))) % C.frames.length;
    const os = OSSOS(), parado = os.map(o => o.quaternion.clone()), w0 = Math.max(0, Math.min(1, (vel - .1) / .9)), w = w0 * w0 * (3 - 2 * w0);
    poseMixamo(C, cicloF); if (w < 1) { os.forEach((o, i) => o.quaternion.copy(parado[i]).slerp(o.quaternion.clone(), w)); pousa(); }
  }
  if (mistura) { mistura.t += dt; const w = Math.min(1, mistura.t / mistura.dur), s = w * w * (3 - 2 * w); OSSOS().forEach((o, i) => o.quaternion.copy(mistura.snap[i]).slerp(o.quaternion.clone(), s)); pousa(); if (mistura.t >= mistura.dur) mistura = null; }
  ultSnap = OSSOS().map(o => o.quaternion.clone());
  fc.putImageData(new ImageData(pixelArt(), FW, FH), 0, 0);
  // sombra do jogo (igual à do personagem original) + o boneco
  const bx = Math.round(sx), by = Math.round(sy); ctx.fillStyle = 'rgba(20,20,24,.30)';
  for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) ctx.fillRect(bx - hw, by + dy, hw * 2 + 1, 1);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(fig, Math.round(sx - PIX), Math.round(sy - PIY)); ctx.restore();
}
{ const orig = PERS.draw; PERS.draw = function (ctx, p, sx, sy) { return (typeof P !== 'undefined' && p === P) ? desenha3d(ctx, p, sx, sy) : orig.call(PERS, ctx, p, sx, sy); }; }
{ const d = document.createElement('div'); d.style.cssText = 'position:fixed;right:10px;bottom:8px;background:rgba(20,16,12,.78);color:#ddd;padding:4px 10px;border-radius:6px;font:12px system-ui;z-index:9'; d.textContent = 'Boneco 3D de teste · L: jab + cruzado (parado)'; document.body.appendChild(d); }
