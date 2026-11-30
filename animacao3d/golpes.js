// Poses por chaves para o boneco 3D (golpes). Depende de boneco.js (quadril, tronco, lados, H0, T).
// Convenção: rotation.x NEGATIVO num membro que pende = vai para a FRENTE; s=+1 é o lado esquerdo do boneco (lado +x).
// Cada chave: hy ajuste da altura do quadril (depois os pés são pousados no chão), qy giro do quadril, ty giro do tronco, tx inclinação (+ = para frente),
// L/R = braço esquerdo/direito {o: ombro x, oz: ombro z, c: cotovelo x}, pL/pR = perna esq./dir. {q: coxa x, j: joelho x}
const K = (qy, ty, tx, L, R, pL, pR, qz = .06) => ({ qy, ty, tx, L, R, pL, pR, qz });


const GL = (o, c, oz = 0) => ({ o, oz, c });   // braço: ombro (frente/trás), cotovelo (dobra), ombro p/ o lado
const pe = (q, j, z = .12, y = .1) => ({ q, j, z, y });
const G_L = GL(-.78, -2.3), G_R = GL(-.7, -2.4);
const mix = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t);
function mixa(a, b, t) { if (typeof a === 'number') return mix(a, b, t); const o = {}; for (const k in a) o[k] = mixa(a[k], b[k], t); return o; }
const PERNA_PADRAO = { z: .28, y: .18 };   // abertura lateral e giro da coxa (joelho para fora); positivo = para fora nas duas pernas
function norm(c) { for (const k of ["L", "R"]) for (const q of ["cz", "cy"]) if (c[k][q] === undefined) c[k][q] = 0; for (const k of ["pL", "pR"]) for (const q in PERNA_PADRAO) if (c[k][q] === undefined) c[k][q] = PERNA_PADRAO[q]; return c; }
function poseGolpe(g, f) {   // f pode ser fracionário; volta ao início
  const n = g.chaves.length, i = Math.floor(f) % n, t = suave(f - Math.floor(f)), p = mixa(norm(g.chaves[i]), norm(g.chaves[(i + 1) % n]), t);
  quadril.rotation.set(0, p.qy, 0); tronco.rotation.set(p.tx, p.ty, 0);
  pescoco.rotation.y = -(p.qy + p.ty) * .85;   // a cabeça olha para o adversário
  for (const s of [-1, 1]) {
    const b = s > 0 ? p.L : p.R, pe = s > 0 ? p.pL : p.pR, L = lados[s];
    L.ombro.rotation.set(b.o, 0, s * b.oz + (s > 0 ? 0 : 0)); L.cotovelo.rotation.order = "ZXY"; L.cotovelo.rotation.set(b.c, s * b.cy, s * b.cz);
    L.quad.rotation.order = "ZXY"; L.quad.rotation.set(pe.q, s * pe.y, s * (p.qz + pe.z)); L.joelho.rotation.set(pe.j, 0, 0);
    L.__yawPe = s * pe.y * .8;
  }
  raiz.updateMatrixWorld(true);   // pés sempre planos: orientação do pé no mundo = só o giro do quadril (+ pontas para fora)
  const qr = raiz.getWorldQuaternion(new T.Quaternion()).invert();
  for (const s of [-1, 1]) { const L = lados[s], rel = qr.clone().multiply(L.joelho.getWorldQuaternion(new T.Quaternion())), want = new T.Quaternion().setFromEuler(new T.Euler(0, quadril.rotation.y + L.__yawPe, 0));
    L.tornozelo.quaternion.copy(rel.invert().multiply(want)); }
  quadril.position.y = H0; raiz.updateMatrixWorld(true);
  quadril.position.y = H0 - new T.Box3().setFromObject(raiz).min.y;   // pousa o pé mais baixo no chão
}

// Golpe em branco para começar um novo no editor (guarda em pé, duas chaves iguais). Os jabs antigos foram apagados.
const GUARDA = () => K(-.1, -.1, .04, G_L, G_R, pe(-.12, .15, .1, .05), pe(.12, .15, .1, .05));
const GOLPES = { novo: { fps: 10, chaves: [GUARDA(), GUARDA()] } }, LS_GOLPE = { novo: 'golpe_novo_v1' }, NOME_GOLPE = { novo: 'Novo golpe' };
function carregaGolpeSalvo(k) { try { const s = localStorage.getItem(LS_GOLPE[k]); if (s) { const g = JSON.parse(s); if (g.chaves && g.chaves.length) { GOLPES[k].chaves = g.chaves; GOLPES[k].fps = g.fps || GOLPES[k].fps; } } } catch (e) { } }
