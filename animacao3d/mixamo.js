// Retarget de animação do Mixamo (posições de juntas) para o boneco 3D: cada segmento do boneco aponta na mesma direção do segmento do Mixamo.
// Depende de boneco.js (T, raiz, quadril, tronco, pescoco, lados, H0) e de um clip { fps, n, frames:[{junta:[x,y,z]}] }.
const _v = (a) => new T.Vector3(a[0], a[1], a[2]);
const _lerpJ = (A, B, t) => { const o = {}; for (const k in A) o[k] = [A[k][0] + (B[k][0] - A[k][0]) * t, A[k][1] + (B[k][1] - A[k][1]) * t, A[k][2] + (B[k][2] - A[k][2]) * t]; return o; };
const _base = (X, Y0) => { X = X.clone().normalize(); const Z = new T.Vector3().crossVectors(X, Y0).normalize(), Y = new T.Vector3().crossVectors(Z, X); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); };
const _alinha = (pqW, dirMundo, restDir) => { const loc = dirMundo.clone().normalize().applyQuaternion(pqW.clone().invert()); return new T.Quaternion().setFromUnitVectors(restDir, loc); };
const BAIXO = new T.Vector3(0, -1, 0), CIMA = new T.Vector3(0, 1, 0), SOLO_REPOUSO = .09;   // altura do tornozelo sobre a base do pé, em repouso (Mixamo)
function poseMixamoPos(clip, f, opc = {}) {
  const n = clip.frames.length, i = Math.floor(f) % n, t = f - Math.floor(f), P = _lerpJ(clip.frames[i], clip.frames[(i + 1) % n], t), V = {}; for (const k in P) V[k] = _v(P[k]);
  const up = CIMA.clone();
  // pelve: linha dos quadris + coluna
  const qP = _base(V.coxaE.clone().sub(V.coxaD), up.clone().lerp(V.peito.clone().sub(V.quadril).normalize(), .5).normalize()); quadril.quaternion.copy(qP);
  // tronco: linha dos ombros + eixo quadril→pescoço
  const qT = _base(V.ombroE.clone().sub(V.ombroD), V.pescoco.clone().sub(V.quadril).normalize()); tronco.quaternion.copy(qP.clone().invert().multiply(qT));
  // cabeça: inclina como no Mixamo e olha para a frente do quadril
  const yawT = Math.atan2(new T.Vector3(0, 0, 1).applyQuaternion(qT).x, new T.Vector3(0, 0, 1).applyQuaternion(qT).z);
  pescoco.quaternion.copy(_alinha(qT, V.cabeca.clone().sub(V.pescoco), CIMA)).premultiply(new T.Quaternion().setFromEuler(new T.Euler(0, -(yawT - Math.atan2(new T.Vector3(0, 0, 1).applyQuaternion(qP).x, new T.Vector3(0, 0, 1).applyQuaternion(qP).z)) * .85, 0)));
  for (const s of [-1, 1]) {
    const L = lados[s], e = s > 0 ? 'E' : 'D', ombro = V['ombro' + e], cot = V['cot' + e], pulso = V['pulso' + e], coxa = V['coxa' + e], joe = V['joe' + e], torn = V['torn' + e], ponta = V['ponta' + e];
    const qO = _alinha(qT, cot.clone().sub(ombro), BAIXO); L.ombro.quaternion.copy(qO);
    const qC = _alinha(qT.clone().multiply(qO), pulso.clone().sub(cot), BAIXO); L.cotovelo.quaternion.copy(qC);
    const qQ = _alinha(qP, joe.clone().sub(coxa), BAIXO); L.quad.quaternion.copy(qQ);
    const qJ = _alinha(qP.clone().multiply(qQ), torn.clone().sub(joe), BAIXO); L.joelho.quaternion.copy(qJ);
    // pé: direção horizontal da ponta; calcanhar sobe quando o tornozelo fica mais alto que no repouso
    const d = ponta.clone().sub(torn), hor = Math.hypot(d.x, d.z), yawF = Math.atan2(d.x, d.z), calc = Math.asin(Math.max(0, Math.min(1, (-d.y - SOLO_REPOUSO) / Math.max(.05, hor + .05))));
    const want = new T.Quaternion().setFromEuler(new T.Euler(Math.max(0, Math.min(.9, calc * 1.2)), yawF, 0, 'YXZ'));
    L.tornozelo.quaternion.copy(qP.clone().multiply(qQ).multiply(qJ).invert().multiply(want));
  }
  raiz.updateMatrixWorld(true);
  quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new T.Box3().setFromObject(raiz).min.y;   // pousa o pé mais baixo no chão
  raiz.updateMatrixWorld(true);
}

// Versão com rotações completas (copia também a torção de braço, antebraço, coxa e canela). Cai para a versão por posições se o clip não tiver 'q'.
function poseMixamo(clip, f) {
  if (!clip.q) return poseMixamoPos(clip, f);
  const n = clip.frames.length, i = Math.floor(f) % n, t = f - Math.floor(f), P = _lerpJ(clip.frames[i], clip.frames[(i + 1) % n], t), V = {}; for (const k in P) V[k] = _v(P[k]);
  const Q = k => new T.Quaternion(...clip.q[i][k]).slerp(new T.Quaternion(...clip.q[(i + 1) % n][k]), t), B = k => new T.Quaternion(...clip.bind.q[k]);
  const D = k => Q(k).multiply(B(k).invert());                                   // rotação em relação ao repouso (T-pose)
  const bp = clip.bind.pos, dirB = (a, b) => _v(bp[b]).sub(_v(bp[a])).normalize();
  const S0 = { E: new T.Quaternion().setFromUnitVectors(BAIXO, dirB('ombroE', 'cotE')), D: new T.Quaternion().setFromUnitVectors(BAIXO, dirB('ombroD', 'cotD')) };   // braço pendurado → braço aberto (T)
  const W = { quadril: D('quadril'), peito: D('peito'), cabeca: D('cabeca') };
  for (const e of ['E', 'D']) { W['ombro' + e] = D('ombro' + e).multiply(S0[e]); W['cot' + e] = D('cot' + e).multiply(S0[e]); W['coxa' + e] = D('coxa' + e); W['joe' + e] = D('joe' + e); }
  const inv = q => q.clone().invert();
  quadril.quaternion.copy(W.quadril); tronco.quaternion.copy(inv(W.quadril).multiply(W.peito)); pescoco.quaternion.copy(inv(W.peito).multiply(W.cabeca));
  for (const s of [-1, 1]) {
    const L = lados[s], e = s > 0 ? 'E' : 'D', torn = V['torn' + e], ponta = V['ponta' + e];
    L.ombro.quaternion.copy(inv(W.peito).multiply(W['ombro' + e])); L.cotovelo.quaternion.copy(inv(W['ombro' + e]).multiply(W['cot' + e]));
    L.quad.quaternion.copy(inv(W.quadril).multiply(W['coxa' + e])); L.joelho.quaternion.copy(inv(W['coxa' + e]).multiply(W['joe' + e]));
    if (clip.q[i]["torn" + e]) { L.tornozelo.quaternion.copy(inv(W["joe" + e]).multiply(D("torn" + e))); continue; }   // pé: rotação real do Mixamo (repouso = pé plano, igual ao nosso)
    const d = ponta.clone().sub(torn), hor = Math.hypot(d.x, d.z), yawF = Math.atan2(d.x, d.z), calc = Math.asin(Math.max(0, Math.min(1, (-d.y - SOLO_REPOUSO) / Math.max(.05, hor + .05))));
    const want = new T.Quaternion().setFromEuler(new T.Euler(Math.max(0, Math.min(.9, calc * 1.2)), yawF, 0, 'YXZ'));
    L.tornozelo.quaternion.copy(inv(W['joe' + e]).multiply(want));
  }
  raiz.updateMatrixWorld(true);
  quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new T.Box3().setFromObject(raiz).min.y;
  raiz.updateMatrixWorld(true);
}
