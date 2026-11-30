// Núcleo da animação por ossos (sem tela): matemática do esqueleto, interpolação das chaves e desenho em pixels.
// Roda no navegador (embutido no editor-pixel/index.html por animacao/embute.mjs) e no Node (testes).
const ANIM = (() => {
  // matriz afim [a, b, c, d, e, f]:  x' = a·x + c·y + e   y' = b·x + d·y + f
  const ID = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];   // aplica n e depois m
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const inv = m => { const det = m[0] * m[3] - m[1] * m[2] || 1e-9; const a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det; return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])]; };
  const tr = (x, y) => [1, 0, 0, 1, x, y];
  const rotEm = (deg, cx, cy) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; };
  const escEm = (sx, sy, cx, cy) => [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
  const POSE0 = () => ({ r: 0, dx: 0, dy: 0, sx: 1, sy: 1 });
  const CAMPOS = ['r', 'dx', 'dy', 'sx', 'sy'];

  // Resolve o esqueleto: para cada osso devolve { base, draw }.
  //   draw = como a IMAGEM do osso é desenhada (leva rotação, deslocamento e escala do osso e dos pais);
  //   a escala de um osso NÃO passa para a imagem dos filhos (só desloca o ponto onde eles se prendem):
  //   encurtar a coxa (para parecer vir em direção à câmera) leva o joelho junto sem encolher a canela.
  function resolve(rig, pose) {
    const out = {}, feito = new Set(), por = Object.fromEntries(rig.partes.map(p => [p.id, p]));
    const rec = p => {
      if (feito.has(p.id)) return; feito.add(p.id);
      const q = Object.assign(POSE0(), pose && pose[p.id]), [px, py] = p.pivo;
      let base = ID;
      if (p.pai) { const pa = por[p.pai]; rec(pa); const o = out[pa.id], L = o.lin; base = [L[0], L[1], L[2], L[3], 0, 0]; const w = ap(o.draw, px, py), l = ap(base, px, py); base[4] = w[0] - l[0]; base[5] = w[1] - l[1]; }
      const R = rotEm(q.r, px, py), draw = mul(base, mul(tr(q.dx, q.dy), mul(R, escEm(q.sx, q.sy, px, py))));
      const rl = [R[0], R[1], R[2], R[3]], b = base, lin = [b[0] * rl[0] + b[2] * rl[1], b[1] * rl[0] + b[3] * rl[1], b[0] * rl[2] + b[2] * rl[3], b[1] * rl[2] + b[3] * rl[3]];   // rotação acumulada (sem escala) para os filhos
      out[p.id] = { base, draw, lin, pivo: ap(mul(base, tr(q.dx, q.dy)), px, py) };   // pivo: onde o ponto de rotação está desenhado
    };
    rig.partes.forEach(rec); return out;
  }
  const ordemZ = rig => rig.partes.filter(p => p.img).sort((a, b) => a.z - b.z);

  // Desenha o quadro: imgs[id] = { w, h, d: RGBA }. Amostragem pelo vizinho mais próximo, sem suavizar.
  // Luz: ângulo (graus) da direção DE ONDE a luz vem, na tela (225 = de cima, da esquerda). A luz fica parada na tela: o que gira é o osso.
  const luzVec = a => { const r = (a == null ? 225 : a) * Math.PI / 180; return [Math.cos(r) * .7071, Math.sin(r) * .7071, .7071]; };
  // Peça com sombra dinâmica (p.sombra + imgs[id].v): a imagem guarda só a cor "normal"; v = posição do pixel na largura do osso (-127..127 = -1..1; -128 = sem sombra, ex.: contorno).
  // Para cada pixel calcula-se a normal (largura do osso girada junto com o osso) e o brilho = normal·luz, que escolhe um tom da rampa (sombra forte, sombra, normal, brilho).
  function renderiza(rig, imgs, pose, opt) {
    const W = rig.w, H = rig.h, buf = new Uint8ClampedArray(W * H * 4), S = resolve(rig, pose), L = luzVec(rig.luz), fixa = !(opt && opt.luzFixa === false);
    for (const p of ordemZ(rig)) {
      const im = imgs[p.id]; if (!im) continue;
      const m = S[p.id].draw, mi = inv(m), cs = [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].map(c => ap(m, c[0], c[1]));
      const x0 = Math.max(0, Math.floor(Math.min(...cs.map(c => c[0])))), x1 = Math.min(W - 1, Math.ceil(Math.max(...cs.map(c => c[0])))), y0 = Math.max(0, Math.floor(Math.min(...cs.map(c => c[1])))), y1 = Math.min(H - 1, Math.ceil(Math.max(...cs.map(c => c[1]))));
      const sh = p.sombra && im.v ? p.sombra : null, lin = S[p.id].lin;
      let ns = null; if (sh) { const np = sh.np; ns = fixa ? [lin[0] * np[0] + lin[2] * np[1], lin[1] * np[0] + lin[3] * np[1]] : np; }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const [u, v] = ap(mi, x + .5, y + .5), ix = Math.floor(u - p.x), iy = Math.floor(v - p.y);
        if (ix < 0 || iy < 0 || ix >= p.w || iy >= p.h) continue;
        const s = (iy * im.w + ix) * 4; if (!im.d[s + 3]) continue;
        let r = im.d[s], g = im.d[s + 1], b = im.d[s + 2];
        if (sh) { const cv = im.v[iy * im.w + ix]; if (cv !== -128) { const c = cv / 127, d = c * (ns[0] * L[0] + ns[1] * L[1]) + Math.sqrt(Math.max(0, 1 - c * c)) * L[2], k = d < sh.lim[0] ? 0 : d < sh.lim[1] ? 1 : d < sh.lim[2] ? 2 : 3, col = sh.rampa[k]; r = col[0]; g = col[1]; b = col[2]; } }
        const d = (y * W + x) * 4; buf[d] = r; buf[d + 1] = g; buf[d + 2] = b; buf[d + 3] = 255;
      }
    }
    return buf;
  }
  // Qual peça está no pixel (x, y) do quadro (a mais por cima), ou null.
  function quemEm(rig, imgs, pose, x, y) {
    const S = resolve(rig, pose);
    for (const p of ordemZ(rig).reverse()) {
      const im = imgs[p.id]; if (!im) continue;
      const [u, v] = ap(inv(S[p.id].draw), x + .5, y + .5), ix = Math.floor(u - p.x), iy = Math.floor(v - p.y);
      if (ix >= 0 && iy >= 0 && ix < p.w && iy < p.h && im.d[(iy * im.w + ix) * 4 + 3]) return p.id;
    }
    return null;
  }

  // ---- chaves: anim = { n, fps, interp: 'linear'|'degraus'|'suave', chaves: { osso: { quadro: {r, dx, dy, sx, sy} } } } ----
  const quadrosDe = ch => Object.keys(ch || {}).map(Number).sort((a, b) => a - b);
  function amostra(chaves, f, interp) {   // pose de UM osso no quadro f
    const ks = quadrosDe(chaves); if (!ks.length) return POSE0();
    const val = k => Object.assign(POSE0(), chaves[k]);
    if (f <= ks[0]) return val(ks[0]); if (f >= ks[ks.length - 1]) return val(ks[ks.length - 1]);
    let i = 0; while (ks[i + 1] <= f) i++;
    const a = ks[i], b = ks[i + 1], A = val(a), B = val(b); let t = (f - a) / (b - a);
    if (interp === 'degraus') t = 0; else if (interp === 'suave') t = t * t * (3 - 2 * t);
    const o = {}; for (const c of CAMPOS) o[c] = A[c] + (B[c] - A[c]) * t; return o;
  }
  function poseEm(anim, f, rig) { const o = {}; for (const p of rig.partes) o[p.id] = amostra(anim.chaves[p.id], f, anim.interp); return o; }
  const novaAnim = (nome, rig, n = 12) => ({ nome, n, fps: 12, interp: 'linear', chaves: Object.fromEntries(rig.partes.map(p => [p.id, { 0: POSE0() }])) });
  return { luzVec, ID, mul, ap, inv, tr, rotEm, escEm, POSE0, CAMPOS, resolve, renderiza, quemEm, quadrosDe, amostra, poseEm, novaAnim };
})();
if (typeof module !== 'undefined') module.exports = ANIM;
