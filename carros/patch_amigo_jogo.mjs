// carro_teste.js: AMIGO. Dentro do carro (parado) F chama o amigo: ele anda até a porta do passageiro, entra (folha entrarP), vai junto (dirigirP). F de novo = ele desce. E (descer) com o amigo dentro: ele desce primeiro e depois você. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('c.am')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("estado: 'parado', t0: 0 };", "estado: 'parado', t0: 0, am: { P: PERS.create('S'), est: 'fora', existe: false, x: 0, y: 0, t0: 0, rota: [], ini: 0, ult: 0, comJog: false } };   // am = amigo: fora | indo | entrando | dentro | saindo");
// dirige: parado enquanto o amigo entra/sai
rep("const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), agora = performance.now();",
  "const sem = c.am.est === 'indo' || c.am.est === 'entrando' || c.am.est === 'saindo', dxx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dyy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), dx = sem ? 0 : dxx, dy = sem ? 0 : dyy, agora = performance.now();");
rep("let acel = false, freia = !!keys.Space;", "let acel = false, freia = !!keys.Space || sem;");
// helpers do amigo
rep("  function poe() {", `  // ---- amigo ----
  function facingFimAmigo() { const r = META.sairP.raiz, a = r[r.length - 1], b = r[Math.max(0, r.length - 4)], dx = -(a[0] - b[0]), dz = a[1] - b[1], ang = ANG[c.dir] * Math.PI / 180, xw = dx * Math.cos(ang) + dz * Math.sin(ang), zw = -dx * Math.sin(ang) + dz * Math.cos(ang), k = Math.round(Math.atan2(zw, xw) / (Math.PI / 4)); return ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]; }
  function chamaAmigo(now) {
    const am = c.am;
    if (am.est === 'dentro') { am.est = 'saindo'; am.t0 = now; am.comJog = false; return; }
    if (am.est !== 'fora') return;
    if (!am.existe) { let p = null; for (const [mx, mz] of [[-6, -2], [-6, 2], [-5, 5], [-5, -5], [-8, 0], [6, 6], [6, -6]]) { const [ox, oy] = emCasas(mx, mz), x = c.x + ox, y = c.y + oy; if (pontoLivre(x, y)) { p = [x, y]; break; } } if (!p) { aviso('Sem espaço para o amigo'); return; } am.x = p[0]; am.y = p[1]; am.existe = true; }
    const de = emMetros(am.x - c.x, am.y - c.y);
    am.est = 'indo'; am.ini = now; am.ult = now; am.rota = rotaAteAPorta(de, [-META.entrarP.raiz[0][0], META.entrarP.raiz[0][1]]);
  }
  function atualizaAmigo(now) {
    const am = c.am;
    if (am.est === 'indo') {
      const dt = Math.min(.05, (now - am.ult) / 1000); am.ult = now;
      const alvoM = am.rota[0], [ox, oy] = emCasas(alvoM[0], alvoM[1]), tx = c.x + ox, ty = c.y + oy, dx = tx - am.x, dy = ty - am.y, d = Math.hypot(dx, dy), ultimo = am.rota.length === 1;
      if (d < .06) { if (!ultimo) am.rota.shift(); else { am.x = tx; am.y = ty; am.est = 'entrando'; am.t0 = now; } }
      else if (now - am.ini > 15000) { const [qx, qy] = emCasas(-META.entrarP.raiz[0][0], META.entrarP.raiz[0][1]); am.x = c.x + qx; am.y = c.y + qy; am.est = 'entrando'; am.t0 = now; }
      else {
        const sdx = ((tx - ty) - (am.x - am.y)) * 64, sdy = ((tx + ty) - (am.x + am.y)) * 32, k = Math.round(Math.atan2(sdy * 2, sdx) / (Math.PI / 4)), [kx, ky] = VET[['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]];
        const v = Math.min(d, VEL * dt); am.x += dx / d * v; am.y += dy / d * v; PERS.step(am.P, kx, ky, false, now);
      }
    } else if (am.est === 'fora') PERS.step(am.P, 0, 0, false, now);
    if (am.est === 'entrando' && now - am.t0 > fim('entrarP') - 600) am.est = 'dentro';
    if (am.est === 'saindo' && now - am.t0 > fim('sairP') - 600) {
      const r = META.sairP.raiz, e = r[r.length - 1], [ox, oy] = emCasas(-e[0], e[1]); am.x = c.x + ox; am.y = c.y + oy; am.P.dir = facingFimAmigo(); am.est = 'fora'; PERS.step(am.P, 0, 0, false, now);
      if (am.comJog) { am.comJog = false; c.v = 0; c.re = false; c.estado = 'saindo'; c.t0 = now; }   // o amigo já desceu: agora é a sua vez
    }
  }
  function poe() {`);
// teclas
rep("if (e.code === 'KeyV' && c.estado === 'parado')", "if (e.code === 'KeyF' && c.on && c.estado === 'dentro' && !c.pass) { if (Math.abs(c.v) > 1.2 || c.dir % 2) aviso('Pare o carro primeiro'); else chamaAmigo(performance.now()); }\n    if (e.code === 'KeyV' && c.estado === 'parado')");
rep("else if (c.estado === 'dentro') { if (Math.abs(c.v) > 1.2 || c.dir % 2) { aviso('Pare o carro para descer'); return; }",
  "else if (c.estado === 'dentro') { if (Math.abs(c.v) > 1.2 || c.dir % 2) { aviso('Pare o carro para descer'); return; }\n        if (!c.pass && (c.am.est === 'indo' || c.am.est === 'entrando' || c.am.est === 'saindo')) return;\n        if (!c.pass && c.am.est === 'dentro') { c.v = 0; c.am.est = 'saindo'; c.am.t0 = now; c.am.comJog = true; return; }   // o amigo desce primeiro");
rep("if (c.on) { c.on = false; c.estado = 'parado'; api.escondido = false; }", "if (c.on) { c.on = false; c.estado = 'parado'; api.escondido = false; if (c.am.est !== 'fora') { c.am.x = c.x; c.am.y = c.y; c.am.est = 'fora'; } }");
// loop
rep("if (c.estado === 'dentro') { if (c.pass)", "atualizaAmigo(now);\n    if (c.estado === 'dentro') { if (c.pass)");
rep("c.estado === 'dentro' ? (c.pass ? 'entrar' : 'dirigir') :", "c.estado === 'dentro' ? (c.pass ? 'entrar' : c.am.est === 'entrando' ? 'entrarP' : c.am.est === 'saindo' ? 'sairP' : c.am.est === 'dentro' ? 'dirigirP' : 'dirigir') :");
rep("c.estado === 'dentro' && c.pass ? META.entrar.frames - 1 :", "c.estado === 'dentro' && !c.pass && (nome === 'entrarP' || nome === 'sairP') ? quadro(nome, (now - c.am.t0) * ACEL) : c.estado === 'dentro' && c.pass ? META.entrar.frames - 1 :");
// desenho do amigo fora do carro
rep("    return [{ d: c.x + c.y, f: () => {", "    const am = c.am, amigo = (am.est === 'fora' || am.est === 'indo') && am.existe ? [{ d: am.x + am.y, f: () => PERS.draw(ctx, am.P, (am.x - am.y) * 64 + M * 64, (am.x + am.y) * 32) }] : [];\n    return [...amigo, { d: c.x + c.y, f: () => {");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
let g = fs.readFileSync('faz_mundo_sprites.mjs', 'utf8');
g = g.replace("dirigir: IMG64('NormalCar1_dirigir') }", "dirigir: IMG64('NormalCar1_dirigir'), entrarP: IMG64('NormalCar1_entrarP'), sairP: IMG64('NormalCar1_sairP'), dirigirP: IMG64('NormalCar1_dirigirP') }").replace("dirigir: META('NormalCar1_dirigir') }", "dirigir: META('NormalCar1_dirigir'), entrarP: META('NormalCar1_entrarP'), sairP: META('NormalCar1_sairP'), dirigirP: META('NormalCar1_dirigirP') }");
fs.writeFileSync('faz_mundo_sprites.mjs', g);
