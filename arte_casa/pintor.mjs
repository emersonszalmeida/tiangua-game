// Desenha caixas em perspectiva 2:1, ponto a ponto, no tamanho do jogo: u ao longo da largura, v do fundo, z para cima (pixels).
// Cada face tem a própria textura (topo, frente, lado); devolver null deixa o ponto vazio. O contorno escuro de cada caixa é automático.
export const CONTORNO = [30, 22, 20];
export const acaso = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
export const tom = (c, d) => c.map(v => Math.max(0, Math.min(255, v + d)));
export function pintor(W, H, OX, OY) {
  const tela = Buffer.alloc(W * H * 4);
  const poe = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) tela.set([c[0], c[1], c[2], 255], (y * W + x) * 4); };
  const pt = (u, v, z) => [OX + u - v, OY + (u + v) / 2 - z];
  function caixa(u0, v0, z0, du, dv, dz, tex, contorno = CONTORNO) {
    const m = new Map(), u1 = u0 + du, v1 = v0 + dv, z1 = z0 + dz;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + .5 - OX, sy = y + .5 - OY; let c = null; const s = 2 * (sy + z1), tu = (s + sx) / 2, tv = (s - sx) / 2;
      if (tu >= u0 && tu <= u1 && tv >= v0 && tv <= v1) c = tex.topo(tu - u0, tv - v0, du, dv);
      else { const fu = sx + v1, fz = (fu + v1) / 2 - sy; if (fu >= u0 && fu <= u1 && fz >= z0 && fz <= z1) c = tex.frente(fu - u0, fz - z0, du, dz);
        else { const lv = u1 - sx, lz = (u1 + lv) / 2 - sy; if (lv >= v0 && lv <= v1 && lz >= z0 && lz <= z1) c = tex.lado(lv - v0, lz - z0, dv, dz); } }
      if (c) m.set(y * W + x, c); }
    for (const [q, c] of m) { const borda = [1, -1, W, -W].some(d => !m.has(q + d)); poe(q % W, q / W | 0, borda && m.size > 24 ? contorno : c); }
  }
  return { tela, poe, pt, caixa };
}
