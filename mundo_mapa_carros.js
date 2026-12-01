// Carros no mapa grande: vaga do carro de dirigir (na rua em frente ao portão da oficina), velocidade por tipo de chão, e o carro vermelho estacionado dentro da oficina.
// Precisa de MT (mundo_mapa_terreno.js), MAPACHAO, RUAS, CARRO_B64 / CARRO_META (sprites_jogo.js).
MT.tile = (x, z) => [10.5 + ((x - MT.X0) + (z - MT.Z0)) / (2 * MT.TM), 13 + ((z - MT.Z0) - (x - MT.X0)) / (2 * MT.TM)];   // plano (m) -> tiles do jogo
MT.noAsfaltoCasas = (tx, ty) => MAPACHAO.noAsfalto(...MT.plano(tx, ty));   // true = em cima do asfalto
// vaga: na rua mais próxima do portão (tile 18,13), na faixa do lado do portão, virado no sentido dessa faixa (mão direita). Devolve [tx, ty, dir16].
MT.vaga = () => {
  const [px, pz] = MT.plano(18.5, 13.5); let b = null;
  for (const r of RUAS) for (let i = 2; i < r.p.length; i += 2) { const ax = r.p[i - 2], az = r.p[i - 1], dx = r.p[i] - ax, dz = r.p[i + 1] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(px - qx, pz - qz); if (!b || d < b.d) b = { d, qx, qz, w: r.w, dx, dz }; }
  const L = Math.hypot(b.dx, b.dz), nx = -b.dz / L, nz = b.dx / L, s = ((px - b.qx) * nx + (pz - b.qz) * nz) >= 0 ? 1 : -1, vx = nx * s, vz = nz * s;   // v: do eixo da rua para o lado do portão
  const off = Math.min(b.w / 4 + .3, b.w / 2 - 1.3), x = b.qx + vx * off, z = b.qz + vz * off, hx = vz, hz = -vx;   // rumo com a faixa à direita
  const dir = (((Math.round(Math.atan2(hx, hz) / (Math.PI / 8)) % 16) + 16) % 16), [tx, ty] = MT.tile(x, z); return [Math.round(tx * 100) / 100, Math.round(ty * 100) / 100, dir];
};
// SOMBRA DO CARRO (pedido do dono, 2026-11-29: o círculo não combinava): a pegada do carro no chão, um retângulo de cantos arredondados do tamanho do carro,
// girado na direção dele (dir16: 0..15, 22,5° cada; no chão a frente aponta para (sen, cos) do ângulo e a tela achata o chão pela metade na vertical).
// Duas faixas: a de fora mais clara, a de dentro mais escura. (sx, sy) = centro do carro no chão = ponto de apoio da imagem.
// Em PIXELS (dono, 2026-11-30): pintada ponto a ponto, 1 pixel do jogo cada, sem borda borrada; guardada pronta para cada uma das 16 direções.
const SOMBRA_CARRO = { LARG: 1.85, COMP: 4.3, RAIO: .45, FORA: .35 };   // metros
const SOMBRAS_CARRO = new Map();
function desenhoSombraCarro(dir, ppm, meio, larg) { const k = dir + '|' + ppm + '|' + (meio || '') + '|' + (larg || ''); let s = SOMBRAS_CARRO.get(k); if (s) return s;
  const a = dir * Math.PI / 8, sn = Math.sin(a), cs = Math.cos(a), S = meio ? { ...SOMBRA_CARRO, LARG: larg * 1.7, COMP: meio * 1.7 } : SOMBRA_CARRO, R = Math.ceil(Math.hypot(S.LARG + S.FORA, S.COMP + S.FORA) / 2 * ppm) + 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = 2 * R; const g = cv.getContext('2d');
  const dentro = (lado, frente, m) => { const r = S.RAIO + m / 2, qx = Math.abs(lado) - ((S.LARG + m) / 2 - r), qy = Math.abs(frente) - ((S.COMP + m) / 2 - r); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) <= r; };
  for (let j = 0; j < 2 * R; j++) for (let i = 0; i < 2 * R; i++) { const x = (i + .5 - R) / ppm, y = 2 * (j + .5 - R) / ppm, lado = cs * x - sn * y, frente = sn * x + cs * y;   // tela -> (lado, frente) em metros
    if (!dentro(lado, frente, S.FORA)) continue; g.fillStyle = dentro(lado, frente, 0) ? 'rgba(14,14,18,.33)' : 'rgba(14,14,18,.14)'; g.fillRect(i, j, 1, 1); }
  s = { cv, R }; SOMBRAS_CARRO.set(k, s); return s; }
function sombraCarro(ctx, sx, sy, dir16, ppm, meio, larg) { const s = desenhoSombraCarro(((Math.round(dir16) % 16) + 16) % 16, ppm, meio, larg);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(s.cv, Math.round(sx) - s.R, Math.round(sy) - s.R); ctx.restore(); }
// carro vermelho: folha própria, com a mesma pintura do azul (carros/gera_carro.html?cor=vermelho)
const CARRO_VERM = (() => {
  let im = null;   // a folha (sprites_jogo.js) só existe depois que a página carrega: começa a usar no primeiro desenho
  return { desenha(ctx, tx, ty, dir) { if (!im) { im = new Image(); im.src = CARRO_B64.vermelho; } if (!im.complete || !im.naturalWidth) return; const meta = CARRO_META.vermelho, [cw, ch] = meta.cell, sx = Math.round((tx - ty) * 64 + M * 64), sy = Math.round((tx + ty) * 32), lin = Math.round(dir * meta.dirs.length / 16) * ch;
    sombraCarro(ctx, sx, sy, dir, MAPACHAO.PPM);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, 0, lin, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); ctx.restore(); } };
})();
