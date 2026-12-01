// PINTURA DO CARRO NO ESTILO DO MUNDO (dono escolheu o azul em 2026-12-01, "um pouco menos sujo"). Usada por gera_carro.html e gera_entrar.html (o carro tem que sair igual nos dois).
// Cor gasta, poeira presa na lataria (acompanha o carro quando ele vira), vidro com reflexo, frisos de porta, maçanetas, placa e contorno escuro como o dos móveis. Precisa de THREE (T).
const ESTILO_CARRO = (() => {
const CORES = { azul: [70, 112, 138], vermelho: [152, 58, 46] };
const SUJEIRA = .65;   // quanta poeira na lataria (1 = o primeiro rascunho)
const MN = [-1.05, -.05, -2.35], RG = 4.7;
const FP = 'varying vec3 p; varying vec3 n; uniform vec3 mn; uniform float rg; void main(){ gl_FragColor = vec4((p - mn) / rg, 1.0); }', FN = 'varying vec3 p; varying vec3 n; void main(){ gl_FragColor = vec4(abs(normalize(n)), 1.0); }';
const acaso = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(acaso(i, j, k), acaso(i + 1, j, k), u), L(acaso(i, j + 1, k), acaso(i + 1, j + 1, k), u), v), L(L(acaso(i, j, k + 1), acaso(i + 1, j, k + 1), u), L(acaso(i, j + 1, k + 1), acaso(i + 1, j + 1, k + 1), u), v), w); };
const mis = (c, a, t) => c.map((v, i) => v + (a[i] - v) * Math.max(0, Math.min(1, t)));
const POEIRA = [132, 108, 80];
// m = medidas do modelo (o padrão é o NormalCar1, o carro do jogador): material da lataria, z dos eixos, onde começam os para-choques, escala das portas, altura do letreiro do táxi
const MODELO = { corpo: 'Blue', eixo: 1.35, ponta: 1.86, portas: 1, teto: 0 };
function pinta(nome, p, n, roda, COR, m) {
  const [x, y, z] = p, lado = n[0] > .55, grao = acaso(Math.floor(x * 26), Math.floor(y * 26), Math.floor(z * 26));
  let c;
  if (nome === m.corpo) { c = COR;
    if (lado && y > .34 && y < .8) { for (const s of [-.98 * m.portas, -.08 * m.portas, .78 * m.portas]) if (Math.abs(z - s) < .016) c = mis(c, [20, 18, 18], .55); for (const s of [-.98 * m.portas, -.08 * m.portas, .78 * m.portas]) if (Math.abs(z - s - .035) < .014) c = mis(c, [255, 250, 235], .22);
      for (const s of [-.78 * m.portas, .12 * m.portas]) if (Math.abs(z - s) < .075 && y > .645 && y < .69) c = [206, 204, 192]; else if (Math.abs(z - s) < .075 && y > .615 && y <= .645) c = mis(c, [20, 18, 18], .5); }
    if (lado && y > .52 && y < .555) c = mis(c, [24, 20, 20], .62);                       // friso de borracha
    if (y < .36 || (Math.abs(z) > m.ponta && y < .54)) c = [58, 56, 58];                     // saia e para-choques de plástico
    const manchao = ruido(x * 2.3, y * 3, z * 2.3); if (manchao > .66) c = mis(c, [204, 196, 176], (manchao - .66) * .28);   // pintura queimada de sol
    const perto = Math.max(0, 1 - Math.min(Math.abs(z - m.eixo), Math.abs(z + m.eixo)) / .75);
    let po = Math.max(0, (.56 - y) / .36) * (.4 + ruido(x * 4, y * 6, z * 4) * .5) + perto * Math.max(0, .7 - y) * ruido(x * 6, y * 7, z * 6) * .75;
    if (ruido(x * 12, y * 2.2, z * 12) > .81 && y < .68 && y > .45) po += .09;               // escorridos
    if (n[1] > .7) po += Math.max(0, ruido(x * 3, 0, z * 3) - .62) * .3;                   // poeira em cima
    c = mis(c, POEIRA, Math.round(Math.min(.5, po * SUJEIRA) * 8) / 8);
    if (grao > .975) c = mis(c, [30, 24, 20], .13); else if (grao < .018) c = mis(c, [235, 225, 205], .08);
    if (m.teto && y > m.teto) c = [214, 176, 60];
  } else if (nome === 'Windows') { c = [44, 56, 66]; const faixa = (((z * 1.1 + y * 2.4) % 1.05) + 1.05) % 1.05; if (faixa < .13) c = [112, 140, 150]; else if (faixa > .2 && faixa < .25) c = [86, 110, 122]; if (y < .84) c = mis(c, POEIRA, .18); if (grao > .98) c = mis(c, POEIRA, .3); }
  else if (nome === 'Black') { c = roda ? [32, 28, 28] : [30, 26, 26]; if (roda && grao > .88) c = mis(c, POEIRA, .35); }
  else if (nome === 'Grey') { c = roda ? [138, 134, 128] : [62, 60, 62]; c = mis(c, POEIRA, roda ? (grao > .75 ? .3 : .05) : Math.max(0, (.4 - y) / .35) * .35 + (grao > .94 ? .2 : 0));
    if (!roda && z > m.ponta + .04 && Math.abs(x) < .32 && y > .34 && y < .48) c = Math.floor(y * 40) % 2 ? [22, 20, 20] : [104, 102, 100]; }
  else if (nome === 'Headlights') c = Math.abs(x) % .2 < .07 ? [250, 238, 200] : [214, 190, 130];
  else if (nome === 'TailLights') c = y > .69 ? [196, 66, 52] : [140, 40, 36];
  else c = [150, 148, 142];
  if (!roda && (nome === m.corpo || nome === 'Grey') && Math.abs(z) > m.ponta + .02 && Math.abs(x) < .24 && y > .4 && y < .54 && n[2] > .5) c = Math.abs(x) < .18 && y > .445 && y < .5 && Math.floor(x * 22) % 2 ? [60, 60, 66] : [210, 208, 196];   // placa
  return c;
}
// o = { T, rd, cena, cam, luz, raiz, malhas, rodas, MAT, lumM, idM, leitura, FW, FH, cor }. O carro já deve estar virado (e as rodas giradas). Devolve { px, I (id do material) }.
function quadro(o) {
  const { T, rd, cena, cam, luz, raiz, malhas, rodas, MAT, lumM, idM, leitura, FW, FH } = o, COR = Array.isArray(o.cor) ? o.cor : CORES[o.cor || 'azul'], m = { ...MODELO, ...o.modelo }, mn = m.mn || MN, rg = m.rg || RG;
  const passe = (nome, frag) => malhas.map(m => { const k = nome + 'M'; if (!m.userData[k]) m.userData[k] = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { off: { value: m.parent.position.clone() }, mn: { value: new T.Vector3(...mn) }, rg: { value: rg } }, vertexShader: 'varying vec3 p; varying vec3 n; uniform vec3 off; void main(){ p = position + off; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: frag }); m.material = m.userData[k]; });
  luz.visible = true; for (const m of malhas) m.material = lumM(m.userData.m); rd.render(cena, cam); const L = leitura();
  luz.visible = false; for (const m of malhas) m.material = idM(m.userData.m); rd.render(cena, cam); const I = leitura();
  passe('pos', FP); rd.render(cena, cam); const P = leitura(); passe('nor', FN); rd.render(cena, cam); const N = leitura();
  // quais pixels são de roda (desenha só as rodas)
  const corpo = raiz.children.filter(g => !rodas.includes(g)); corpo.forEach(g => g.visible = false); for (const m of malhas) m.material = idM(m.userData.m); rd.render(cena, cam); const R = leitura(); corpo.forEach(g => g.visible = true);
  const nomes = Object.keys(MAT), out = new Uint8ClampedArray(FW * FH * 4), id = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH) ? 0 : (I[(y * FW + x) * 4 + 3] ? Math.round(I[(y * FW + x) * 4]) : 0);
  const nor = (x, y) => { const i = (y * FW + x) * 4; return [N[i] / 255, N[i + 1] / 255, N[i + 2] / 255]; };
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const a = id(x, y); if (!a) continue; const nome = nomes[a - 1], i = (y * FW + x) * 4, v = (L[i] + L[i + 1] + L[i + 2]) / 3 / 255;
    const p = [0, 1, 2].map(k => mn[k] + P[i + k] / 255 * rg), n = nor(x, y), roda = R[i + 3] > 0 && Math.round(R[i]) === a && p[1] < .75 && Math.abs(Math.abs(p[2]) - m.eixo) < .55;
    let col = pinta(nome, p, n, roda, COR, m);
    const tomL = v < .28 ? .6 : v < .52 ? .76 : v < .74 ? .9 : 1.07; col = col.map(c => c * tomL);
    if (nome === m.corpo && v >= .74 && n[1] > .75) col = mis(col, [255, 244, 220], .1);
    const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
    if (nb.some(([X, Y]) => !id(X, Y))) col = [34, 24, 20];
    else if (nb.some(([X, Y]) => { const b = id(X, Y); return b !== a && b > a; })) col = mis(col, [26, 20, 18], .55);
    else if (nome === m.corpo && [[x + 1, y], [x, y + 1]].some(([X, Y]) => { if (id(X, Y) !== a) return false; const q = nor(X, Y); return Math.abs(n[0] - q[0]) + Math.abs(n[1] - q[1]) + Math.abs(n[2] - q[2]) > .42; })) col = mis(col, [26, 20, 18], .26);
    out.set([col[0], col[1], col[2], 255], i); }
  return { px: out, I };
}
// medidas do modelo lidas do .obj (V = vértices, objs = [{ nome, tris }]): para a pintura e para achar o banco do motorista
function medidas(V, objs, teto) {
  const caixa = vs => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const i of vs) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], V[i][k]); mx[k] = Math.max(mx[k], V[i][k]); } return { mn, mx, c: mn.map((a, k) => (a + mx[k]) / 2) }; };
  const todos = caixa(V.map((_, i) => i)), vidros = caixa(objs.flatMap(o => o.tris).filter(t => t.m === 'Windows').flatMap(t => t.v)), meio = Math.max(-todos.mn[2], todos.mx[2]), eixos = [];
  for (const o of objs) if (/Wheel/.test(o.nome)) eixos.push(Math.abs(caixa(o.tris.flatMap(t => t.v)).c[2]));
  return { todos, vidros, meio, largura: Math.max(todos.mx[0], -todos.mn[0]), banco: vidros.c[2] + (vidros.mx[2] - vidros.mn[2]) * .08,
    modelo: { eixo: eixos.reduce((a, b) => a + b, 0) / eixos.length, ponta: meio - .25, portas: meio / 2.11, teto: teto || 0, mn: todos.mn.map(a => a - .12), rg: Math.max(...todos.mx.map((a, k) => a - todos.mn[k])) + .3 } };
}
return { quadro, CORES, medidas };
})();
