// TRÂNSITO (pedido do dono, 2026-12-01): carros circulando pelas ruas do mapa, na mão direita. Existem só em volta do personagem: nascem fora da tela e somem longe.
// Freiam atrás de outro veículo, param para o pedestre e para o carro do jogador, e depois de um instante contornam quem está parado se a contramão estiver livre.
// O jogador não atravessa os carros (a pé nem dirigindo). À noite andam de farol aceso (mundo_mapa_farol.js). Desenhos: mundo_mapa_transito_folha.js (faz_transito.mjs).
// Posições em metros do plano (o mesmo das RUAS); rumo (hx, hz); a direita de quem vai é (-hz, hx). Usa: RUAS, MT, MAPACHAO, TRANSITO_FOLHAS, CARROT, carroBloqueado, sombraCarro, ctx, cv, K, hx, hy, hsx, hsy, M.
const TRANSITO = (() => {
  const CFG = { carros: 10, perto: 28, longe: 100, some: 140 };   // quantos ao mesmo tempo; nascem entre 'perto' e 'longe' metros (fora da tela); somem além de 'some'
  const VEL = { trunk: 11, primary: 10, secondary: 8.5, tertiary: 7.5, residential: 5.5, service: 3.5 };   // m/s por tipo de rua
  const PASSO_RODA = .106;
  // DIREÇÃO IGUAL À DO CARRO DO JOGADOR (dono, 2026-12-01: "contornam deslizando, e fazem curvas deslizando"): 16 direções, vira um passo de cada vez perdendo um pouco de velocidade,
  // e anda SEMPRE para onde o desenho aponta, para a frente ou de ré. Nunca anda de lado.
  const ACEL = 2.5, FREIO = 11, VRE = 2.4, TURNO_MS = 90, TURNO_M = .45, PERDA_PASSO = .93, FOLGA_DIR = Math.PI / 8 * .68;   // m/s², m/s², m/s; tempo e distância mínimos entre passos; ângulo que faz virar
  const rumo = d => [Math.sin(d * Math.PI / 8), Math.cos(d * Math.PI / 8)], difAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  // ---- rede: os vértices das ruas, ligados; pontas que encostam no meio de outra rua viram esquina; becos sem saída ficam de fora ----
  let rede = null;
  function montaRede() {
    const nos = [], grade = new Map(), CEL = 4;
    const no = (x, z) => { const i = Math.floor(x / CEL), j = Math.floor(z / CEL); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const k of grade.get(a + ',' + b) || []) if (Math.hypot(nos[k].x - x, nos[k].z - z) < 1.2) return k;
      const k = nos.length; nos.push({ x, z, l: new Map() }); (grade.get(i + ',' + j) || grade.set(i + ',' + j, []).get(i + ',' + j)).push(k); return k; };
    let trechos = []; const pontas = [];
    RUAS.forEach((r, n) => { let ant = no(r.p[0], r.p[1]); pontas.push([ant, n]); for (let i = 2; i < r.p.length; i += 2) { const k = no(r.p[i], r.p[i + 1]); if (k !== ant) trechos.push([ant, k, n]); ant = k; } pontas.push([ant, n]); });
    for (const [e, n] of pontas) { if (trechos.some(([a, b, m]) => m !== n && (a === e || b === e))) continue; const P = nos[e]; let m = null;
      for (const t of trechos) { if (t[2] === n || t[0] === e || t[1] === e) continue; const A = nos[t[0]], B = nos[t[1]], dx = B.x - A.x, dz = B.z - A.z, u = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.z - A.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(P.x - A.x - dx * u, P.z - A.z - dz * u); if (d < 8 && (!m || d < m.d)) m = { d, t, x: A.x + dx * u, z: A.z + dz * u }; }
      if (!m) continue; const q = no(m.x, m.z); if (q !== m.t[0] && q !== m.t[1]) { trechos.push([q, m.t[1], m.t[2]]); m.t[1] = q; } if (q !== e) trechos.push([e, q, n]); }
    for (const [a, b, n] of trechos) { if (a === b) continue; nos[a].l.set(b, n); nos[b].l.set(a, n); }
    // saídas do mapa: as pontas soltas da BR. As outras pontas soltas (becos) são cortadas até a esquina
    const saida = new Set(); nos.forEach((p, i) => { if (p.l.size === 1 && RUAS[[...p.l.values()][0]].c === 'trunk') saida.add(i); });
    const fila = nos.map((p, i) => i).filter(i => nos[i].l.size < 2 && !saida.has(i));
    while (fila.length) { const i = fila.pop(); for (const v of [...nos[i].l.keys()]) { nos[v].l.delete(i); nos[i].l.delete(v); if (nos[v].l.size < 2 && !saida.has(v)) fila.push(v); } }
    return { nos, nucleo: nos.map((p, i) => i).filter(i => nos[i].l.size >= 2) };
  }
  const medidaDe = c => c.medida || TRANSITO_FOLHAS[c.tipo];
  const carros = []; let seq = 0, antes = 0, proxNasce = 0, vistos = [];
  const imagens = new Map(), imagem = src => { let i = imagens.get(src); if (!i) { i = new Image(); i.src = src; imagens.set(src, i); } return i; };
  // ---- caminho de um carro: lista de pontos com a distância acumulada; s = onde ele está nela ----
  const poeNo = (c, k, rua) => { const p = rede.nos[k], u = c.cam[c.cam.length - 1]; c.cam.push({ x: p.x, z: p.z, k, s: u ? u.s + Math.hypot(p.x - u.x, p.z - u.z) : 0 }); if (u) u.rua = rua; };
  function estica(c) {
    while (c.cam[c.cam.length - 1].s - c.s < 45) { const u = c.cam[c.cam.length - 1], a = c.cam[c.cam.length - 2], ops = [...rede.nos[u.k].l].filter(([v]) => v !== a.k); if (!ops.length) return;
      const dx = u.x - a.x, dz = u.z - a.z, n = Math.hypot(dx, dz) || 1, pesos = ops.map(([v]) => { const p = rede.nos[v], ex = p.x - u.x, ez = p.z - u.z, cos = (dx * ex + dz * ez) / n / (Math.hypot(ex, ez) || 1); return cos < -.5 ? .001 : Math.pow(cos + 1, 3) + .15; });   // prefere seguir reto
      let r = Math.random() * pesos.reduce((s, v) => s + v, 0), i = 0; while (i < ops.length - 1 && (r -= pesos[i]) > 0) i++; poeNo(c, ops[i][0], ops[i][1]); }
  }
  function ponto(c, s) { const l = c.cam; let i = 1; while (i < l.length - 1 && l[i].s < s) i++; const a = l[i - 1], b = l[i], u = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, rua: a.rua }; }
  // centro da rua alisado e rumo em s (as esquinas viram curva)
  function eixo(c, s) { const a = ponto(c, s - 2.5), m = ponto(c, s), b = ponto(c, s + 2.5), p = ponto(c, s - 3.5), q = ponto(c, s + 3.5); let dx = q.x - p.x, dz = q.z - p.z; const n = Math.hypot(dx, dz); if (n < .3) { dx = c.hx; dz = c.hz; } else { dx /= n; dz /= n; }
    return { x: (a.x + 2 * m.x + b.x) / 4, z: (a.z + 2 * m.z + b.z) / 4, hx: dx, hz: dz, rua: RUAS[m.rua !== undefined ? m.rua : c.cam[c.cam.length - 2].rua] }; }
  // distância do meio da rua até o meio da faixa
  const faixaDe = (c, r) => r.w >= 12 ? c.faixa * r.w : Math.max(.9, Math.min(r.w / 4 + .15, r.w / 2 - 1.15));
  const naFaixa = (e, off) => [e.x - e.hz * off, e.z + e.hx * off];
  // onde ele está ao longo do caminho (anda junto com o carro, para a frente ou para trás) e a que distância do meio da rua
  function localiza(c) { let melhor = c.s, md = 1e9; for (let s = c.s - (c.v < 0 ? 3 : .5); s <= c.s + 3.5; s += .25) { if (s < 0) continue; const e = eixo(c, s), d = Math.hypot(c.x - e.x, c.z - e.z); if (d < md) { md = d; melhor = s; } }
    c.s = melhor; const e = eixo(c, c.s); c.off = (c.x - e.x) * -e.hz + (c.z - e.z) * e.hx; c.rua = e.rua; return e; }
  const telaDe = (x, z) => { const [tx, ty] = MT.tile(x, z); return { tx, ty, sx: Math.round((tx - ty) * 64 + M * 64), sy: Math.round((tx + ty) * 32) }; };
  const naTela = (p, folga) => Math.abs(p.sx - hsx) < cv.width / 2 / K + folga && Math.abs(p.sy - hsy) < cv.height / 2 / K + folga;
  function nasce(eu) {
    const livres = rede.nucleo.filter(k => { const p = rede.nos[k], d = Math.hypot(p.x - eu[0], p.z - eu[1]); return d > CFG.perto && d < CFG.longe && !naTela(telaDe(p.x, p.z), 150) && !carros.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 20); });
    if (!livres.length) return; const k = livres[Math.floor(Math.random() * livres.length)], viz = [...rede.nos[k].l]; if (!viz.length) return;
    const dist = ([v]) => Math.hypot(rede.nos[v].x - eu[0], rede.nos[v].z - eu[1]), ida = Math.random() < .65 ? viz.sort((a, b) => dist(a) - dist(b))[0] : viz[Math.floor(Math.random() * viz.length)];   // a maioria vem para o lado do personagem
    const usados = carros.filter(o => !o.fica).map(o => o.tipo), poucos = TRANSITO_FOLHAS.map((f, i) => [usados.filter(u => u === i).length + Math.random(), i]).sort((a, b) => a[0] - b[0])[0][1];
    const c = { id: ++seq, tipo: poucos, cam: [], re: 0, recuos: 0, giroEm: 0, giroS: 0, s: 0, v: 0, dist: 0, hx: 0, hz: 1, dir: 0, faixa: Math.random() < .5 ? .15 : .36, pressa: .85 + Math.random() * .25, vejo: null, parado: 0, desvio: null, fura: 0 };
    poeNo(c, k); poeNo(c, ida[0], ida[1]); estica(c); const e = eixo(c, 0); c.off = faixaDe(c, e.rua); [c.x, c.z] = naFaixa(e, c.off); c.dir = (Math.round(Math.atan2(e.hx, e.hz) / (Math.PI / 8)) + 16) % 16; [c.hx, c.hz] = rumo(c.dir); c.rua = e.rua; c.v = VEL[e.rua.c] * .7 || 4;
    if (naTela(telaDe(c.x, c.z), 120) || carros.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 14)) return; carros.push(c);
  }
  // ---- o que pode estar no caminho: pontos [x, z, dono] ----
  const aPe = () => !CARROT.ocupado() || CARROT.estado() === 'indo';
  function obstaculos() {
    const l = [];
    for (const o of carros) { const m = medidaDe(o).meio - 1.1, de = o.fica ? { jog: 'p' + o.id, parado: true } : o; for (const u of [-m, 0, m]) l.push({ x: o.x + o.hx * u, z: o.z + o.hz * u, de, raio: 1.9, corpo: 1.1 }); }
    const k = CARROT.car; if (k.on) { const [x, z] = MT.plano(k.x, k.y), a = k.dir * Math.PI / 8, dono = { jog: 'carro', parado: Math.abs(k.v || 0) < .3 }; for (const u of [-1.7, 0, 1.7]) l.push({ x: x + Math.sin(a) * u, z: z + Math.cos(a) * u, de: dono, raio: 2, corpo: 1.1 }); }
    if (typeof LUTA !== 'undefined') LUTA.todos.forEach((f, i) => { if (!LUTA.vivo(f)) return; const [x, z] = MT.plano(f.x, f.y); l.push({ x, z, de: { jog: 'luta' + (f.id || i), parado: true }, raio: 1.6, corpo: .5 }); });   // quem está brigando na rua também é pedestre
    if (aPe()) { const [x, z] = MT.plano(hx, hy); l.push({ x, z, de: { jog: 'pe', parado: true }, raio: 1.6, corpo: .5 }); }
    return l;
  }
  // primeiro obstáculo no caminho (até 18 m à frente): { vao, o } ou null
  function frente(c, obs, agora) {
    const meio = TRANSITO_FOLHAS[c.tipo].meio;
    for (let d = 1.5; d <= meio + 18; d += 1) { const e = eixo(c, c.s + d), alvo = c.desvio ? c.desvio.off : faixaDe(c, e.rua), [x, z] = naFaixa(e, c.off + (alvo - c.off) * Math.min(1, Math.max(0, d - 1) / 6));
      for (const o of obs) { if (o.de === c || Math.hypot(o.x - x, o.z - z) > o.raio) continue; if ((o.x - c.x) * c.hx + (o.z - c.z) * c.hz < .5) continue;   // atrás ou ao lado
        const t = o.de.tipo !== undefined ? o.de : null;
        if (t) { const mesmoSentido = t.hx * c.hx + t.hz * c.hz > .7; if (agora < c.fura || (!mesmoSentido && t.vejo === c && t.id > c.id)) continue; }   // cruzamento: quando um vê o outro, passa o mais antigo
        return { vao: d - meio - o.corpo, o: o.de }; } }
    return null;
  }
  // parado atrás de alguém que não vai sair: passa pela esquerda, se couber e a contramão estiver livre
  function tentaContornar(c, o, obs) {
    const dele = obs.filter(q => q.de === o); if (!dele.length) return false; const q = dele[Math.floor(dele.length / 2)];
    const d = Math.max(0, (q.x - c.x) * c.hx + (q.z - c.z) * c.hz), e = eixo(c, c.s + d), lat = (q.x - e.x) * -e.hz + (q.z - e.z) * e.hx, alvo = Math.max(-(e.rua.w / 2 - .6), lat - 3.2); if (lat - alvo < 2.5) return false;
    if (carros.some(k => k !== c && (k.desvio || (k.hx * c.hx + k.hz * c.hz < -.3 && (k.v > 1 || k.id < c.id))) && Math.hypot(k.x - q.x, k.z - q.z) < 32)) return false;   // um de cada vez (entre dois parados de frente, passa o mais antigo)
    c.desvio = { off: alvo, o, x: q.x, z: q.z }; c.parado = 0; return true;
  }
  // dá para andar de ré? (nada logo atrás)
  function atrasLivre(c, obs) { const meio = TRANSITO_FOLHAS[c.tipo].meio; return !obs.some(o => { if (o.de === c) return false; const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.hx + dz * c.hz; return f < 0 && -f < meio + o.corpo + 1.3 && Math.abs(dz * c.hx - dx * c.hz) < o.raio + .3; }); }
  // quando está travado: contorna, dá ré para ter espaço, ou espera
  function destrava(c, f, obs, agora) {
    const o = f.o;
    if (o.jog && o.parado) {
      if (c.desvio) { if (c.parado > .8 && atrasLivre(c, obs)) { c.re = 4; c.parado = 0; } return; }   // começou a contornar e não passou: ré e tenta de novo
      if (c.parado > (o.jog === 'pe' ? 2.5 : 1.5)) { if (f.vao < 4.5 && atrasLivre(c, obs)) { c.re = 6 - Math.max(0, f.vao); c.parado = 0; } else tentaContornar(c, o, obs); }   // perto demais para sair: ré primeiro
    } else if (o.tipo !== undefined && c.desvio && c.parado > 2.5 && o.hx * c.hx + o.hz * c.hz < -.3 && atrasLivre(c, obs)) { c.desvio = null; c.re = 4; c.parado = 0;   // contornando deu de cara com quem vem: desiste, volta de ré e deixa passar
    } else if (o.tipo !== undefined && c.parado > 5 && o.hx * c.hx + o.hz * c.hz < .7) { c.parado = 0; c.recuos++;   // travado de frente ou no cruzamento (fila no mesmo sentido só espera): o mais novo recua
      if (c.recuos <= 2 && c.id > o.id && atrasLivre(c, obs)) c.re = 4; }
  }
  function passo(agora) {
    if (!rede) rede = montaRede(); const dt = Math.min(.05, antes ? (agora - antes) / 1000 : 0); antes = agora; const eu = MT.plano(hx, hy);
    for (let i = carros.length - 1; i >= 0; i--) { const c = carros[i]; if (c.meu || c.preso) continue; if (c.sai || Math.hypot(c.x - eu[0], c.z - eu[1]) > CFG.some || (!c.fica && c.cam[c.cam.length - 1].s - c.s < 3) || (carros.some(o => o.id < c.id && Math.hypot(o.x - c.x, o.z - c.z) < 2.2) && !naTela(telaDe(c.x, c.z), 120))) carros.splice(i, 1); }   // longe, ou chegou numa saída do mapa
    const andando = carros.filter(o => !o.fica).length; if (andando < CFG.carros && agora >= proxNasce) { proxNasce = agora + (andando < CFG.carros / 2 ? 60 : 700); nasce(eu); }
    const obs = obstaculos();
    for (const c of carros) {
      if (c.fica) { c.v = 0; c.vejo = null; continue; }
      estica(c); const meio = TRANSITO_FOLHAS[c.tipo].meio, aqui = localiza(c), f = frente(c, obs, agora); c.vejo = f && f.o.tipo !== undefined ? f.o : null;
      const adiante = eixo(c, c.s + 9), curva = aqui.hx * adiante.hx + aqui.hz * adiante.hz < .85;
      // para onde ele quer ir: um ponto da faixa um pouco à frente
      const olha = curva ? 3.4 : 4 + Math.max(0, c.v) * .3, la = eixo(c, c.s + olha), faixa = c.desvio ? c.desvio.off : faixaDe(c, la.rua), [tx, tz] = naFaixa(la, faixa), erro = difAng(Math.atan2(tx - c.x, tz - c.z), c.dir * Math.PI / 8);
      let quer = (VEL[aqui.rua.c] || 5) * c.pressa * (curva ? .55 : 1) * (c.desvio ? .6 : 1) * (Math.abs(erro) > .9 ? .45 : 1);
      if (f) { const folga = f.o.jog && f.o.parado && !c.desvio ? 7 : 1.6; quer = Math.min(quer, Math.max(0, (f.vao - folga) * 1.1)); }
      for (const k of carros) { if (c.desvio || k === c || !k.desvio || k.hx * c.hx + k.hz * c.hz > -.3) continue; const dx = k.desvio.x - c.x, dz = k.desvio.z - c.z, dist = dx * c.hx + dz * c.hz;   // alguém vindo está ocupando a minha faixa para contornar: espera antes
        if (dist > 9 && dist < 40 && Math.abs(dz * c.hx - dx * c.hz) < 8) quer = Math.min(quer, Math.max(0, (dist - 15) * .8)); }
      if (c.desvio && f && f.o.jog && f.vao > .9) quer = Math.max(quer, 1.2);   // contornando: passa devagar
      if (c.re > 0 && !atrasLivre(c, obs)) c.re = 0;
      if (c.re > 0) c.v = Math.max(-VRE, Math.min(0, c.v) - ACEL * dt);
      else { if (c.v < 0) c.v = Math.min(0, c.v + FREIO * dt); else c.v += Math.max(-FREIO * dt, Math.min(ACEL * dt, quer - c.v)); if (f && f.vao < .8 && c.v > 0) c.v = 0; }
      const m = c.v * dt; c.x += c.hx * m; c.z += c.hz * m; c.dist += m; c.giroS += Math.abs(m); if (c.re > 0) c.re = Math.max(0, c.re + m);
      // vira como o carro do jogador: um passo de cada vez, andando
      if (c.re <= 0 && c.v > .3 && Math.abs(erro) > FOLGA_DIR && agora - c.giroEm >= TURNO_MS && c.giroS >= TURNO_M) { c.dir = (c.dir + (erro > 0 ? 1 : 15)) % 16; [c.hx, c.hz] = rumo(c.dir); c.giroEm = agora; c.giroS = 0; c.v *= PERDA_PASSO; }
      if (c.desvio) { const q = obs.find(x => x.de.jog && x.de.jog === c.desvio.o.jog); if (!q || (q.x - c.x) * c.hx + (q.z - c.z) * c.hz < -(meio + 3)) c.desvio = null; }
      if (f && c.re <= 0 && Math.abs(c.v) < .4) { c.parado += dt; destrava(c, f, obs, agora); } else c.parado = 0;
      if (c.v > 2.5) c.recuos = 0;
      while (c.cam.length > 3 && c.cam[1].s < c.s - 14) c.cam.shift();
      // nó no trânsito (vários esperando uns pelos outros): fora da tela o carro sai de cena; na tela, depois de um tempo, ele força a passagem
      if (!c.ref || Math.hypot(c.x - c.ref[0], c.z - c.ref[1]) > 6) { c.ref = [c.x, c.z]; c.travado = 0; } else if (c.vejo) c.travado += dt;
      if (c.travado > 7 && !naTela(telaDe(c.x, c.z), 120)) c.sai = true; else if (c.travado > 15) { c.fura = agora + 4000; c.travado = 0; }
    }
  }
  // ---- desenho: entram na lista do jogo junto com o carro do jogador ----
  function itens(agora) {
    vistos = []; if (window.EDITA) return []; passo(agora); const ppm = MAPACHAO.PPM, out = [];
    for (const c of carros) { const p = telaDe(c.x, c.z); if (!naTela(p, 700)) continue; if (c.pinta) { const pinta = c.pinta; if (naTela(p, 220)) out.push({ d: p.tx + p.ty, f: () => pinta(p.sx, p.sy) }); continue; } const folha = TRANSITO_FOLHAS[c.tipo]; const [cw, ch] = folha.cell, [ax, ay] = folha.anchor, im = imagem(folha.src), q = ((Math.floor(c.dist / PASSO_RODA) % 4) + 4) % 4;
      const v = { dir: c.dir, sx: p.sx, sy: p.sy, d: p.tx + p.ty, folha, im, lentes: imagem(folha.lentes), q }; vistos.push(v); if (!im.complete || !im.naturalWidth || !naTela(p, 220)) continue;
      out.push({ d: v.d, f: () => { sombraCarro(ctx, v.sx, v.sy, v.dir, ppm, folha.meio, folha.largura); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, q * cw, v.dir * ch, cw, ch, v.sx - Math.round(ax), v.sy - Math.round(ay), cw, ch); ctx.restore(); } }); }
    return out;
  }
  // ---- colisão ----
  // o ponto (em casas) está dentro de um carro do trânsito (com a folga pedida)? devolve o carro
  function naCasa(x, y, aoLongo, aoLado) { if (!carros.length) return null; const [px, pz] = MT.plano(x, y);
    return carros.find(c => { const f = medidaDe(c), dx = px - c.x, dz = pz - c.z; return Math.abs(dx * c.hx + dz * c.hz) < f.meio + aoLongo && Math.abs(dz * c.hx - dx * c.hz) < f.largura + aoLado; }) || null; }
  const distancia = (c, x, y) => { const [px, pz] = MT.plano(x, y); return Math.hypot(px - c.x, pz - c.z); };
  // a pé: não entra no carro; quem já está encostado pode sair (só barra o passo que aproxima)
  const bateAPe = (x, y) => { const c = naCasa(x, y, .3, .15); return !!c && distancia(c, x, y) < distancia(c, hx, hy) - 1e-6; };
  const doCarro = (x, y) => { const c = naCasa(x, y, 0, -.15); return !!c && distancia(c, CARROT.car.x, CARROT.car.y) > 2.5; };   // para o carro do jogador
  { const itens0 = CARROT.itens, bate0 = CARROT.bate; CARROT.itens = agora => [...itens0(agora), ...itens(agora)]; CARROT.bate = (x, y) => bate0(x, y) || bateAPe(x, y);
    const bloq0 = typeof carroBloqueado === 'function' ? carroBloqueado : () => false; carroBloqueado = (x, y) => bloq0(x, y) || doCarro(x, y); }
  // um carro parado fora do trânsito (o que o jogador largou)
  const parado = o => { const c = Object.assign({ id: ++seq, cam: [], s: 0, v: 0, dist: 0, re: 0, fica: true, vejo: null, desvio: null }, o); [c.hx, c.hz] = rumo(c.dir); carros.push(c); return c; };
  return { itens, carros, visiveis: () => vistos, rede: () => rede, CFG, naCasa, parado, rumo, telaDe, medidaDe };
})();
