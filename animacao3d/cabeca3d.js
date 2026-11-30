// Cabeça 3D esculpida a partir dos 8 desenhos do dono (CABECAS): mantém só os voxels cuja projeção cai dentro da silhueta desenhada em TODAS as vistas
// (casco visual). A cor de cada voxel vem do desenho da vista mais parecida com o ângulo em que se está olhando.
const C3 = (function () {
  const EL = Math.atan(.5), CE = Math.cos(EL), SE = Math.sin(EL), ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 }, NOMES = Object.keys(ANG);
  function proj(x, y, z, aDeg, h, R0) { const a = aDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = x * c + z * s, Z = -x * s + z * c; return [h.w / 2 + X, R0 - (y * CE - Z * SE), Z]; }
  function celula(h, col, row) { const c = Math.floor(col), r = Math.floor(row); if (c < 0 || r < 0 || c >= h.w || r >= h.h) return '.'; return h.linhas[r][c]; }
  function esculpe(CAB, R0, passo, tol) {
    const vox = [], L = 12;
    for (let y = -L; y <= L; y += passo) for (let x = -L; x <= L; x += passo) for (let z = -L; z <= L; z += passo) {
      let falhas = 0; for (const n of NOMES) { const h = CAB[n], p = proj(x, y, z, ANG[n], h, R0); if (celula(h, p[0], p[1]) === '.') if (++falhas > tol) break; }
      if (falhas <= tol) vox.push([x, y, z]);
    }
    return vox;
  }
  const COR = { O: [110, 78, 57], S: [221, 184, 163], H: [63, 63, 63], E: [193, 146, 118] };
  // desenhos sem o contorno marrom (cada célula O vira a cor da célula não-contorno mais próxima); o contorno é refeito na borda
  const cacheSemO = new WeakMap();
  function semO(CAB) { if (cacheSemO.has(CAB)) return cacheSemO.get(CAB); const R = {};
    for (const n of NOMES) { const h = CAB[n], g = h.linhas.map(l => l.split('')); let mudou = true; while (mudou) { mudou = false; const novo = g.map(l => l.slice());
      for (let r = 0; r < h.h; r++) for (let c = 0; c < h.w; c++) { if (g[r][c] !== 'O') continue; const cnt = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = (g[r + dy] || [])[c + dx]; if (t && t !== 'O' && t !== '.') cnt[t] = (cnt[t] || 0) + 1; } const m = Object.entries(cnt).sort((p, q) => q[1] - p[1])[0]; if (m) { novo[r][c] = m[0]; mudou = true; } }
      for (let r = 0; r < h.h; r++) g[r] = novo[r]; }
      R[n] = { w: h.w, h: h.h, linhas: g.map(l => l.join('')) }; }
    cacheSemO.set(CAB, R); return R; }
  // desenha a cabeça (voxels) com a rotação M (3x3 por linhas, modelo -> mundo; o modelo olha para +z). Pivô = pescoço. (cx,cy) = onde cai o centro do modelo SEM inclinar.
  // Quando a cabeça só gira (sem inclinar) perto de uma direção desenhada, mostra os pixels do dono; senão usa o volume.
  function desenhaR(CAB, vox, R0, M, W, H, cx, cy, oc) {
    const cls = new Array(W * H).fill(null), zb = new Float32Array(W * H).fill(-1e9), pv = [0, -9, 0];
    const dist = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180), maisPerto = a => { let m = 'S', d0 = 1e9; for (const n of NOMES) { const d = dist(a, ANG[n]); if (d < d0) { d0 = d; m = n; } } return [m, d0]; };
    let aDeg = Math.atan2(M[2], M[8]) * 180 / Math.PI;                 // para onde o rosto olha (M * (0,0,1) = (M[2], M[5], M[8]))
    const [cam, dcam] = maisPerto(aDeg), exato = M[4] > .9976 && dcam < 4;   // M[4] = componente y do "para cima" da cabeça (1 = sem inclinar)
    if (exato) { const a = ANG[cam] * Math.PI / 180; M = [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)]; aDeg = ANG[cam]; }
    const PVS = -pv[1] * CE;
    for (const [x0, y0, z0] of vox) {
      const dx = x0 - pv[0], dy = y0 - pv[1], dz = z0 - pv[2], X = M[0] * dx + M[1] * dy + M[2] * dz, Y = M[3] * dx + M[4] * dy + M[5] * dz, Z = M[6] * dx + M[7] * dy + M[8] * dz;
      const sx = Math.floor(cx + X), sy = Math.floor(cy + PVS - (Y * CE - Z * SE));
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const k = sy * W + sx; if (Z <= zb[k]) continue;
      if (oc) { const bx = oc.ox + sx, by = oc.oy + sy; if (bx >= 0 && by >= 0 && bx < oc.FW && by < oc.FH && oc.dep[by * oc.FW + bx] < oc.dp - Z * oc.mpp - oc.tol) continue; }   // o corpo está mais perto da câmera que este ponto da cabeça: fica escondido
      const fonte = exato ? cam : (Math.hypot(x0, z0) < 3 ? maisPerto(aDeg)[0] : maisPerto(Math.atan2(x0, z0) * 180 / Math.PI)[0]), hs = (exato ? CAB : semO(CAB))[fonte], q = proj(x0, y0, z0, ANG[fonte], hs, R0);
      zb[k] = Z; cls[k] = celula(hs, q[0], q[1]);
    }
    if (!exato) {
      const viz = (i, c, r) => { const o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const xx = c + dx, yy = r + dy; o.push(xx < 0 || yy < 0 || xx >= W || yy >= H ? null : cls[yy * W + xx]); } return o; };
      let nova = cls.slice();
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const i = r * W + c, v = viz(i, c, r), n4 = [v[0], v[1], v[2], v[3]].filter(t => t).length;
        if (!cls[i] && n4 >= 3) { const cnt = {}; v.forEach(t => { if (t && t !== 'O') cnt[t] = (cnt[t] || 0) + 1; }); const m = Object.entries(cnt).sort((p, q2) => q2[1] - p[1])[0]; nova[i] = m ? m[0] : 'S'; }   // buraco: tapa
        else if (cls[i] && n4 <= 1) nova[i] = null; }   // pontinho solto: tira
      cls.splice(0, cls.length, ...nova);
      nova = cls.slice();
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const i = r * W + c; if (!cls[i]) continue; const v = viz(i, c, r);
        if (v[0] === null || v[1] === null || v[2] === null || v[3] === null) nova[i] = 'O';   // borda da silhueta = contorno
        else if (cls[i] === 'O') { const cnt = {}; v.forEach(t => { if (t && t !== 'O') cnt[t] = (cnt[t] || 0) + 1; }); const m = Object.entries(cnt).sort((p, q2) => q2[1] - p[1])[0]; if (m) nova[i] = m[0]; } }   // contorno que ficou no meio vira a cor do vizinho
      cls.splice(0, cls.length, ...nova);
    }
    const px = new Uint8ClampedArray(W * H * 4); cls.forEach((t, k) => { if (t && t !== '.') { const col = COR[t] || COR.S; px.set([col[0], col[1], col[2], 255], k * 4); } });
    return px;
  }
  // versão com ângulos: gira (yaw), inclina (pitch, queixo p/ baixo) e de lado (roll); M = Ry * Rz * Rx
  function desenha(CAB, vox, R0, aDeg, pitch, roll, W, H, cx, cy) {
    const r = Math.PI / 180, ca = Math.cos(aDeg * r), sa = Math.sin(aDeg * r), cp = Math.cos(pitch * r), sp = Math.sin(pitch * r), cl = Math.cos(roll * r), sl = Math.sin(roll * r);
    const mul = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; };
    const Ry = [ca, 0, sa, 0, 1, 0, -sa, 0, ca], Rz = [cl, -sl, 0, sl, cl, 0, 0, 0, 1], Rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp];
    return desenhaR(CAB, vox, R0, mul(Ry, mul(Rz, Rx)), W, H, cx, cy);
  }
  return { ANG, NOMES, esculpe, desenha, desenhaR, proj, celula, COR };
})();
if (typeof module !== 'undefined') module.exports = C3;
