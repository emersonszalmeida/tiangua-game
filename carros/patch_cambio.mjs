// carro_teste.js: câmbio automático P R N D (Shift sobe, Ctrl desce, ou clique no painel). D = frente, R = ré (a tecla é para onde o carro vai, ele fica virado ao contrário). Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('trocaMarcha')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
const i0 = s.indexOf("  function dirige(dt) {\n"), i1 = s.indexOf("    const [sx, sy] = emCasas(META.sair.raiz[0][0]");
if (i0 < 0 || i1 < 0) throw new Error('bloco dirige não achado');
const novo = `  const MARCHAS = ['P', 'R', 'N', 'D'];
  const painel = document.createElement('div');
  painel.style.cssText = 'position:fixed;right:16px;bottom:16px;display:none;gap:6px;z-index:50;font:bold 18px sans-serif;user-select:none';
  const botoes = {};
  for (const m of MARCHAS) { const b = document.createElement('div'); b.textContent = m; b.style.cssText = 'width:38px;height:38px;line-height:38px;text-align:center;border-radius:6px;cursor:pointer;color:#fff;background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.35)'; for (const ev of ['mousedown', 'mouseup', 'click', 'pointerdown']) b.addEventListener(ev, e => e.stopPropagation()); b.addEventListener('click', () => poeMarcha(m)); painel.appendChild(b); botoes[m] = b; }
  document.body.appendChild(painel);
  function atualizaPainel() { const vis = c.estado === 'dentro' ? 'flex' : 'none'; if (painel.style.display !== vis) painel.style.display = vis; for (const m of MARCHAS) { const on = m === c.marcha; botoes[m].style.background = on ? (m === 'R' ? '#c0392b' : m === 'D' ? '#2e8b57' : '#d4a017') : 'rgba(0,0,0,.55)'; botoes[m].style.borderColor = on ? '#fff' : 'rgba(255,255,255,.35)'; } }
  function poeMarcha(n) {
    if (c.estado !== 'dentro' || n === c.marcha) return;
    const par = [c.marcha, n].sort().join('');
    if (par !== 'DN' && par !== 'NR') { if (Math.abs(c.v) > 1.2) { aviso('Pare o carro para trocar de marcha'); return; } c.v = 0; }   // D<->N e N<->R com o carro andando pode; o resto só quase parado
    c.marcha = n; atualizaPainel();
  }
  function trocaMarcha(delta) { poeMarcha(MARCHAS[Math.max(0, Math.min(3, MARCHAS.indexOf(c.marcha) + delta))]); }
  function dirige(dt) {
    const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), agora = performance.now(), M_ = c.marcha;
    let acel = false, freia = !!keys.Space;
    if (M_ === 'P') freia = true;
    else if ((M_ === 'D' || M_ === 'R') && (dx || dy)) {
      const nome = dy < 0 ? (dx < 0 ? 'NW' : dx > 0 ? 'NE' : 'N') : dy > 0 ? (dx < 0 ? 'SW' : dx > 0 ? 'SE' : 'S') : dx < 0 ? 'W' : 'E', atual = NOMES_DIR[((c.teclaAlvo || 0)) / 2] || 'S';
      if (nome.length === 2) c.diagEm = agora;
      if (!(nome.length === 1 && atual.length === 2 && atual.includes(nome) && agora - c.diagEm < 150)) c.teclaAlvo = NOMES_DIR.indexOf(nome) * 2;   // soltar uma das duas teclas da diagonal quase junto não muda o alvo
      c.alvo = (c.teclaAlvo + (M_ === 'R' ? 8 : 0)) % 16;   // em R o carro fica virado para o lado contrário ao da tecla
      const falta = ((c.alvo - c.dir + 24) % 16) - 8;   // -8..7: passos até o alvo (sinal = lado)
      if (Math.abs(falta) > 4) freia = true;   // tecla do lado oposto: só freia, não vira o carro
      else {
        if (falta !== 0 && agora - c.tGiro >= TURNO_MS) { c.tGiro = agora; c.lado = falta > 0 ? 1 : -1; c.dir = (c.dir + c.lado + 16) % 16; c.rumo = ANG[c.dir]; c.v *= PERDA_PASSO; }
        acel = true;
      }
    }
    if (M_ === 'D' && acel && c.v >= 0) c.v = Math.min(VMAX, c.v + ACEL_M * dt);
    else if (M_ === 'R' && acel && c.v <= 0) c.v = Math.max(VRE, c.v - ACEL_M * .7 * dt);
    else if (M_ === 'D' && c.v < 0 || M_ === 'R' && c.v > 0) freia = true;
    else if (!acel) { const a0 = Math.abs(c.v) - ATRITO * dt; c.v = Math.sign(c.v) * Math.max(0, a0); }
    if (freia) { const a1 = Math.abs(c.v) - (M_ === 'P' ? FREIO * 2 : FREIO) * dt; c.v = Math.sign(c.v) * Math.max(0, a1); }
    c.freiando = freia;
    const a = ANG[c.dir] * Math.PI / 180, m = c.v * dt, [ox, oy] = emCasasMundo(Math.sin(a) * m, Math.cos(a) * m);
    if (carroLivre(c.x + ox, c.y + oy, a)) { c.x += ox; c.y += oy; c.dist += m; }
    else if (carroLivre(c.x + ox, c.y, a)) { c.x += ox; c.dist += m * .5; c.v *= .8; }
    else if (carroLivre(c.x, c.y + oy, a)) { c.y += oy; c.dist += m * .5; c.v *= .8; }
    else c.v = 0;
    if ((!acel) && Math.abs(c.v) < .05 && c.dir % 2) { c.dir = (c.dir + (c.lado || 1) + 16) % 16; c.alvo = c.dir; c.rumo = ANG[c.dir]; }   // parou: trava numa das 8 direções principais
`;
s = s.slice(0, i0) + novo + s.slice(i1);
rep("if (e.code === 'KeyV' && c.estado === 'parado')", "if (c.estado === 'dentro') { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') trocaMarcha(1); if (e.code === 'ControlLeft' || e.code === 'ControlRight') trocaMarcha(-1); }\n    if (e.code === 'KeyV' && c.estado === 'parado')");
rep("if (Math.abs(c.v) > 1.2 || c.dir % 2) { aviso('Pare o carro para descer'); return; } c.v = 0;", "if (Math.abs(c.v) > 1.2 || c.dir % 2) { aviso('Pare o carro para descer'); return; } c.v = 0; c.marcha = 'P'; atualizaPainel();");
rep("c.rumo = ANG[c.dir]; c.alvo = c.dir; c.v = 0; c.ultD = now;", "c.rumo = ANG[c.dir]; c.alvo = c.dir; c.teclaAlvo = c.dir; c.marcha = 'D'; c.v = 0; c.ultD = now; atualizaPainel();");
rep("const nome = c.estado === 'indo' ? 'parado' :", "if (c.on === false || c.estado !== 'dentro') atualizaPainel();\n    const nome = c.estado === 'indo' ? 'parado' :");
rep("if (c.on) { c.on = false; c.estado = 'parado'; api.escondido = false; }", "if (c.on) { c.on = false; c.estado = 'parado'; api.escondido = false; atualizaPainel(); }");
rep("dir: 0, estado: 'parado',", "dir: 0, marcha: 'D', estado: 'parado',");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
