// carro_teste.js: dirigir (W/S acelera e freia, A/D vira); rodas giram pela distância; para nas paredes e árvores. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('function dirige')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("// E perto do carro (até LONGE_MAX casas)", "// Dentro do carro: W/S (ou setas) acelera e freia/ré, A/D vira. E com o carro quase parado = descer.\n// E perto do carro (até LONGE_MAX casas)");
rep("const c = { ult: 0,", "const VMAX = 12, VRE = -4, ACEL_M = 6, FREIO = 14, ATRITO = 3.5, GIRO = 85, PASSO_RODA = .106;   // m/s, m/s, m/s², m/s², m/s², graus/s; metros por quadro de roda (18°)\n  const c = { v: 0, rumo: 0, dist: 0, ultD: 0, ult: 0,");
rep("  function poe() {", `  // metros no mundo (x = direita da tela, z = para baixo) -> casas
  function emCasasMundo(xw, zw) { const sx = xw * PPM, sy = zw * PPM * .5; return [(sx / 64 + sy / 32) / 2, (sy / 32 - sx / 64) / 2]; }
  function pontoLivre(x, y) { try { return x > .3 && y > .3 && x < M - .3 && y < M - .3 && !objetos.some(o => bateArv(o, x, y)) && !bateParede(x, y); } catch (e) { return true; } }
  function carroLivre(x, y, a) {   // centro, frente e traseira (e os cantos da frente/traseira) do carro
    for (const [l, lado] of [[0, 0], [2.3, 0], [-2.3, 0], [2.0, .9], [2.0, -.9], [-2.0, .9], [-2.0, -.9]]) { const [ox, oy] = emCasasMundo(Math.sin(a) * l + Math.cos(a) * lado, Math.cos(a) * l - Math.sin(a) * lado); if (!pontoLivre(x + ox, y + oy)) return false; }
    return true;
  }
  function dirige(dt) {
    const f = keys.KeyW || keys.ArrowUp, t = keys.KeyS || keys.ArrowDown, e = keys.KeyA || keys.ArrowLeft, d = keys.KeyD || keys.ArrowRight;
    if (f) c.v = c.v >= 0 ? Math.min(VMAX, c.v + ACEL_M * dt) : Math.min(0, c.v + FREIO * dt);
    else if (t) c.v = c.v > 0 ? Math.max(0, c.v - FREIO * dt) : Math.max(VRE, c.v - ACEL_M * .7 * dt);
    else c.v = c.v > 0 ? Math.max(0, c.v - ATRITO * dt) : Math.min(0, c.v + ATRITO * dt);
    const giro = (e ? 1 : 0) - (d ? 1 : 0);   // A: esquerda (o rumo cresce), D: direita; em ré inverte
    if (giro && Math.abs(c.v) > .3) c.rumo += giro * GIRO * Math.min(1, Math.abs(c.v) / 3) * Math.sign(c.v) * dt;
    c.rumo = (((c.rumo + 180) % 360) + 360) % 360 - 180; c.dir = ((Math.round(c.rumo / 45) % 8) + 8) % 8;
    const a = c.rumo * Math.PI / 180, m = c.v * dt, [ox, oy] = emCasasMundo(Math.sin(a) * m, Math.cos(a) * m);
    if (carroLivre(c.x + ox, c.y + oy, a)) { c.x += ox; c.y += oy; c.dist += m; }
    else if (carroLivre(c.x + ox, c.y, a)) { c.x += ox; c.dist += m * .5; c.v *= .8; }
    else if (carroLivre(c.x, c.y + oy, a)) { c.y += oy; c.dist += m * .5; c.v *= .8; }
    else c.v = 0;
    const [sx, sy] = emCasas(META.sair.raiz[0][0], META.sair.raiz[0][1]); hx = c.x + sx; hy = c.y + sy;   // o jogador (e a câmera) fica no banco do motorista
  }
  function poe() {`);
rep("else if (c.estado === 'dentro') { c.estado = 'saindo'; c.t0 = now; }", "else if (c.estado === 'dentro') { if (Math.abs(c.v) > 1.2) { aviso('Pare o carro para descer'); return; } c.v = 0; c.estado = 'saindo'; c.t0 = now; }");
rep("if (c.estado === 'entrando' && now - c.t0 > fim('entrar') - 600) c.estado = 'dentro';", "if (c.estado === 'entrando' && now - c.t0 > fim('entrar') - 600) { c.estado = 'dentro'; c.rumo = ANG[c.dir]; c.v = 0; c.ultD = now; }\n    if (c.estado === 'dentro') { const dt = Math.min(.05, (now - c.ultD) / 1000); c.ultD = now; dirige(dt); }");
rep("c.estado === 'entrando' || c.estado === 'dentro' ? 'entrar' :", "c.estado === 'entrando' ? 'entrar' : c.estado === 'dentro' ? 'dirigir' :");
rep("c.estado === 'dentro' ? meta.frames - 1 :", "c.estado === 'dentro' ? (((Math.floor(c.dist / PASSO_RODA) % 4) + 4) % 4) :");
fs.writeFileSync('carro_teste.js', s);
let g = fs.readFileSync('faz_mundo_sprites.mjs', 'utf8');
g = g.replace("sair: IMG64('NormalCar1_sair') }", "sair: IMG64('NormalCar1_sair'), dirigir: IMG64('NormalCar1_dirigir') }").replace("sair: META('NormalCar1_sair') }", "sair: META('NormalCar1_sair'), dirigir: META('NormalCar1_dirigir') }");
fs.writeFileSync('faz_mundo_sprites.mjs', g);
console.log('ok');
