// Gera mundo_mapa.html a partir de mundo.html: o chão vira o MAPA GRANDE (ruas com asfalto, BR) e o cenário antigo fica reduzido à oficina + quarto dos fundos.
// Uso: node faz_mundo_mapa.mjs   (rode depois de node faz_mundo.mjs)
import fs from 'node:fs';
let s = fs.readFileSync('mundo.html', 'utf8').replace(/\r\n/g, '\n'), falhou = 0;
const troca = (de, para) => { if (!s.includes(de)) { console.log('NÃO ACHOU:', de.slice(0, 80)); falhou++; return; } s = s.replace(de, () => para); };
const corta = (ini, fim, por = '') => { const a = s.indexOf(ini), b = s.indexOf(fim, a + 1); if (a < 0 || b < 0) { console.log('NÃO ACHOU corte:', ini.slice(0, 60)); falhou++; return; } s = s.slice(0, a) + por + s.slice(b); };
troca('<title>Mundo</title>', '<title>Mundo — mapa grande</title>');
troca('<script', '<script src="tiangua_mapa/ruas_mapa.js"></script><script src="tiangua_mapa/asfalto_tex.js"></script><script src="tiangua_mapa/mapa_chao.js"></script><script src="mundo_mapa_terreno.js"></script>\n<script');
troca('<script src="terreno_motor.js"></script>', '<script src="terreno_motor_mapa.js"></script>');
// motor de terreno: lê o tipo da célula de KIND_FN (mundo inteiro) e ganha drawView (desenha só as células visíveis)
{ let t = fs.readFileSync('terreno_motor.js', 'utf8').replace(/\r\n/g, '\n');
  const ant = 'const kindOf = (cx, cy) => { if (cx < 0'; if (!t.includes(ant)) { console.log('NÃO ACHOU kindOf'); falhou++; }
  t = t.replace(ant, 'const kindOf = (cx, cy) => { if (window.KIND_FN) return window.KIND_FN(cx, cy); if (cx < 0');
  const fim = t.lastIndexOf('})();'); if (fim < 0) { console.log('NÃO ACHOU fim do motor'); falhou++; }
  t = t.slice(0, fim) + `  TERR.drawView = function (c, cx0, cx1, cy0, cy1, tela) {   // desenha as células [cx0..cx1] × [cy0..cy1] (mundo sem limite)
    if (!TERR.ready) return; const cells = []; for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { if (tela) { const px = M * 64 + (cx - cy) * 64 - 64, py = (cx + cy) * 32; if (px + 128 < tela.x0 || px > tela.x1 || py + 64 < tela.y0 || py > tela.y1) continue; } cells.push([cx, cy]); }
    cells.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1])); if (PIECES.size > 3000) PIECES.clear();
    const at = (cx, cy) => [M * 64 + (cx - cy) * 64 - 64, (cx + cy) * 32], mod3 = n => ((n % 3) + 3) % 3;
    for (const [cx, cy] of cells) { const [x, y] = at(cx, cy); c.drawImage(IMGT[mod3(cx) + ',' + mod3(-cy)], x, y); }
    for (const [cx, cy] of cells) { const p = pieceCanvas(cx, cy, kindOf(cx, cy)); if (p) { const [x, y] = at(cx, cy); c.drawImage(p, x, y); } }
  };
` + t.slice(fim);
  fs.writeFileSync('terreno_motor_mapa.js', t); }
// chão: o mapa grande no lugar do terreno de blocos. O bloco de tiles (10,5; 13) = centro da planta da oficina+quarto fica no ponto (X0, Z0) do mapa (o círculo do dono).
troca('if (TERR.cv) ctx.drawImage(TERR.cv, 0, 0);', `{ const X0 = -391.8, Z0 = 196.8, PM = MAPACHAO.PPM, sx0 = (10.5 - 13) * 64 + M * 64, sy0 = (10.5 + 13) * 32;
    const R = MT.visiveis(hsx, hsy, cv.width, cv.height, K); TERR.drawView(ctx, R.cx0, R.cx1, R.cy0, R.cy1, R.tela); objetos = MT.objetos(R);   // grama, terra, árvores e enfeites das células visíveis
    ctx.save(); ctx.translate(sx0 - X0 * PM, sy0 - Z0 * PM / 2); ctx.scale(PM, PM / 2);
    const cxm = X0 + (hsx - sx0) / PM, czm = Z0 + (hsy - sy0) / (PM / 2), hw = cv.width / 2 / K / PM + 20, hh = cv.height / 2 / K / (PM / 2) + 20;
    MAPACHAO.desenha(ctx, cxm - hw, cxm + hw, czm - hh, czm + hh); ctx.restore(); }`);
// anda pelo mapa inteiro (sem a borda do bloco 64x64)
{ const a = s.indexOf('x > .3 && y > .3 && x < M - .3 && y < M - .3 && '); if (a < 0) { console.log('NÃO ACHOU limites'); falhou++; } else s = s.replace('x > .3 && y > .3 && x < M - .3 && y < M - .3 && ', ''); }
// carro de dirigir: o do jogo (carro.js) sem a borda do bloco, mais lento fora do asfalto; sempre liberado e estacionado na rua em frente ao portão
{ let t = fs.readFileSync('carro.js', 'utf8').split('\r\n').join('\n'); const tr = (de, para) => { if (!t.includes(de)) { console.log('NÃO ACHOU em carro.js:', de.slice(0, 60)); falhou++; return; } t = t.replace(de, () => para); };
  tr('x > .3 && y > .3 && x < M - .3 && y < M - .3 && ', '');
  tr('function dirige(dt) {', "const vmaxAqui = () => (typeof MT !== 'undefined' ? MT.noAsfaltoCasas(c.x, c.y) : true) ? VMAX : 6;   // fora do asfalto: 6 m/s\n  function dirige(dt) {");
  tr('Math.min(VMAX, Math.max(0, c.v) + ACEL_M * dt)', 'Math.min(vmaxAqui(), Math.max(0, c.v) + ACEL_M * dt)');
  tr('    const a = ANG[c.dir] * Math.PI / 180, m = c.v * dt, [ox, oy]', '    if (c.v > vmaxAqui()) c.v = Math.max(vmaxAqui(), c.v - 8 * dt);\n    const a = ANG[c.dir] * Math.PI / 180, m = c.v * dt, [ox, oy]');
  // ao descer do carro, se a porta der em parede, o personagem vai para o ponto livre mais perto; sombra = pegada do carro (sombraCarro em mundo_mapa_carros.js)
  tr('  function bate(x, y) {', "  // ao descer do carro o personagem fica ao lado da porta; se ali for parede, árvore ou o próprio carro (carro estacionado colado no muro), vai para o ponto livre mais perto (dono, 2026-11-29: \"saiu do carro e ficou preso na parede\")\n  function desprende() { const semParede = (x, y) => { for (let i = 1; i <= 30; i++) { const u = i / 30, px = c.x + (x - c.x) * u, py = c.y + (y - c.y) * u; try { if (bateParede(px, py)) return false; } catch (e) { return true; } } return true; };   // do centro do carro até o ponto sem atravessar parede (não pula para dentro de outro cômodo)\n    const ok = (x, y) => pontoLivre(x, y) && !bate(x, y) && semParede(x, y); if (ok(hx, hy)) return;\n    for (let r = .1; r <= 4; r += .1) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r; if (ok(x, y)) { hx = x; hy = y; return; } } }\n  function bate(x, y) {");
  // a caixa do carro, com ou sem gente dentro (colisão dos NPCs, em luta.js) — estava só no carro_mapa.html
  tr('  function bate(x, y) {', '  const caixa = (x, y) => { if (!c.on) return false; const [mx, mz] = emMetros(x - c.x, y - c.y); return Math.abs(mx) < 1.0 && Math.abs(mz) < 2.35; };   // a caixa do carro, com ou sem gente dentro (colisão dos NPCs)\n  function bate(x, y) {');
  tr('  const api = { vestir,', '  const api = { caixa, vestir,');
  tr("    if (c.estado === 'saindo' && now - c.t0 > fim('sair') - 600) { segue('sair', 1e9); viraNoFim(); c.estado = 'parado'; api.escondido = false; }", "    if (c.estado === 'saindo' && now - c.t0 > fim('sair') - 600) { segue('sair', 1e9); viraNoFim(); c.estado = 'parado'; api.escondido = false; desprende(); }");
  tr("      ctx.fillStyle = 'rgba(20,20,24,.30)'; ctx.beginPath(); ctx.ellipse(sx, sy, 1.9 * 1.3 * PPM * .5 * 1.05, 1.9 * 1.3 * PPM * .25, 0, 0, Math.PI * 2); ctx.fill();", "      if (typeof sombraCarro === 'function') sombraCarro(ctx, sx, sy, c.dir, PPM, medida && medida.meio, medida && medida.largura); else { ctx.fillStyle = 'rgba(20,20,24,.30)'; ctx.beginPath(); ctx.ellipse(sx, sy, 1.9 * 1.3 * PPM * .5 * 1.05, 1.9 * 1.3 * PPM * .25, 0, 0, Math.PI * 2); ctx.fill(); }");
  fs.writeFileSync('carro_mapa.js', t); }
troca('<script src="carro.js"></script>', '<script src="carro_mapa.js"></script>');
troca('<script src="mundo_mapa_terreno.js"></script>', '<script src="mundo_mapa_terreno.js"></script><script src="mundo_mapa_carros.js"></script>');
troca("SAVE_KEY = 'mundo_v2'", "SAVE_KEY = 'mundo_mapa_v1'");   // não mistura o progresso com o do mundo.html
troca('const p = J.f.cp || [19.0, 16.4, 0]; CARROT.poeEm(p[0], p[1], p[2]); CARROT.disponivel = !!J.f.carro && !J.f.carroOk;', 'const p = J.f.cp || MT.vaga(); CARROT.poeEm(p[0], p[1], p[2]); CARROT.disponivel = true;');
// carro vermelho dentro da oficina, no lugar da caixa antiga
corta('  const rodas = (dx, dy)', '  const cx1 = movel(', `  const carro = { x: 10.65, y: 12.15, w: .9, d: 1.9, bloq: true, npc: true, carro: true, dir: 14, get dd() { return this.x + this.y + (this.w + this.d) / 2 + .15; }, desenha: now => CARRO_VERM.desenha(ctx, carro.x + carro.w / 2, carro.y + carro.d / 2, carro.dir) }; MOVEIS.push(carro);   // carro de cliente (vermelho), virado ao longo da oficina
  liga(carro, 11.1, 13.1, 2.4, 'Olhar o carro', texto('Um carro de cliente, parado há semanas esperando uma peça que nunca chega. A lataria está fria.'));
`);
troca('out.push({ d: m.x + m.y + m.w, f: () => m.desenha(now) })', 'out.push({ d: m.dd !== undefined ? m.dd : m.x + m.y + m.w, f: () => m.desenha(now) })');
// cena: só quarto + oficina
troca('<script src="mundo_mapa_carros.js"></script>', '<script src="mundo_mapa_carros.js"></script><script src="casa_layout.js"></script><script src="mundo_mapa_editor.js"></script>');
if (!fs.existsSync('casa_layout.js')) fs.writeFileSync('casa_layout.js', '// Posições dos móveis e personagens (gerado pelo editor da casa: F2 em mundo_mapa.html). Vazio = posições originais.\nconst CASA_LAYOUT = null;\n');
troca('function autosave() { }', 'function autosave() { if (typeof CASA_EDIT !== "undefined") CASA_EDIT.salvaCasa(); }');   // as ferramentas de parede/piso do chao.html chamam autosave()
troca("if (!pisos.has(c0x + ',' + c0y)) return null;", "if (!pisos.has(c0x + ',' + c0y)) return null; const DEN = window.DENTRO && window.DENTRO.size ? window.DENTRO : null; if (DEN && !DEN.has(c0x + ',' + c0y)) return null;");   // piso de dentro marcado no editor: só nele as paredes de frente baixam, mesmo com a sala aberta
troca("if (!pisos.has(k)) { aberta = true; continue; }", "if (!pisos.has(k) || (DEN && !DEN.has(k))) { if (!DEN) aberta = true; continue; }");
troca('const liga = (m, x, y, r, rot, f, ativo) => INTER.push({ x, y, r, rot, f, ativo });', 'const liga = (m, x, y, r, rot, f, ativo) => INTER.push({ x, y, r, rot, f, ativo, m });');
troca("desenhaNpc('tadeu', 15.6, 14.7,", "desenhaNpc('tadeu', tad.x + .25, tad.y + .25,");
troca('MOVEIS.push(tad);', 'MOVEIS.push(tad); TAD = tad;');
troca('const tadeuPerto = () => Math.hypot(hx - 15.6, hy - 14.7) < 2.4;', 'const tadeuPerto = () => Math.hypot(hx - (TAD.x + .25), hy - (TAD.y + .25)) < 2.4;');
troca('Math.hypot(hx - 15.6, hy - 14.7) < 2.8', 'Math.hypot(hx - (TAD.x + .25), hy - (TAD.y + .25)) < 2.8');
troca('function cenaTick(dt) {\n  carroTick();', 'function cenaTick(dt) {\n  carroTick(); if (window.EDITA) return;   // editor da casa aberto: o tempo e a história param');
troca('function interagir() { ', 'function interagir() { if (window.EDITA) return; ');
troca('  return out;\n}\n// ---- atmosfera', '  if (window.EDITA) out.push(...CASA_EDIT.overlay());\n  return out;\n}\n// ---- atmosfera');
corta('  for (const L of LUZES) out.push({ d: L.x + L.y + .3', '  if (window.EDITA) out.push(...CASA_EDIT.overlay());', '');   // a lâmpada não aparece no jogo, só o efeito de luz
troca('out.push({ d: dMovel(m), f: () => desenhaMovel(m) })', 'out.push({ d: ajustaMuro(m, dMovel(m)), f: () => desenhaMovel(m) })');
troca('out.push({ d: m.dd !== undefined ? m.dd : m.x + m.y + m.w, f: () => m.desenha(now) })', 'out.push({ d: ajustaMuro(m, m.dd !== undefined ? m.dd : m.x + m.y + m.w), f: () => m.desenha(now) })');
// ATENÇÃO (2026-11-29): no mundo_mapa.html o ambiente() foi reescrito à mão (luz por lugar: ESCURECE_DENTRO); ao regerar, refazer essa parte
// luz da oficina (dono, 2026-11-29): a mesma do quarto, sem piscar; posição já no mapa grande (no editor F2 é a "Luz 2", dá para mover)
const LUZ_Q = "  LUZES.push({ x: 6.8, y: 11.7, z: 90, r: 230, pisca: true });"; troca(LUZ_Q, "  LUZES.push({ x: 6.8, y: 11.7, z: 90, r: 380, pisca: true });   // quarto: r 380 enche o cômodo todo por igual (dono, 2026-11-29; antes 230 = mancha só perto da lâmpada)\n  LUZES.push({ x: 12.5, y: 12.0, z: 90, r: 480 });   // oficina (maior que o quarto: r 480 cobre a oficina toda) (dono, 2026-11-29): a mesma luz do quarto, sem piscar; posição já no mapa grande (no editor F2 é a \"Luz 2\", dá para mover)");   // quarto com alcance 380 e a luz da oficina
troca("  const Hh = w => w.p.k === 'door'", "  window.ALT_PAREDE = new Map(inf.map(w => [w.p.a + '|' + w.p.c + '|' + w.p.n, w.p.k === 'low' ? 12 : w.corta ? 27 : 93]));   // altura de cada parede neste quadro (o brilho da luz usa)\n  const Hh = w => w.p.k === 'door'");
troca('function geraCena01() {', `var TAD = { x: 15.35, y: 14.45 };
function geraCena01() {
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) MAP[y][x] = 'grama_baixa';
  objetos = []; paredes = []; pisos = new Set(); ITENS_MUNDO = [];
  const pw = new Map(), par = (a, c, n, k) => pw.set(a + '|' + c + '|' + n, { a, c, n, k });
  for (let y = 10; y <= 12; y++) for (let x = 5; x <= 7; x++) pisos.add(x + ',' + y);          // quarto (x 5..7, y 10..12)
  for (let y = 10; y <= 15; y++) for (let x = 8; x <= 15; x++) pisos.add(x + ',' + y);         // oficina (x 8..15, y 10..15)
  for (let n = 5; n <= 15; n++) par('x', 10, n, 'high');
  for (let n = 5; n <= 7; n++) par('x', 13, n, 'high');
  for (let n = 8; n <= 15; n++) par('x', 16, n, 'high');
  for (let n = 10; n <= 12; n++) par('y', 5, n, 'high');
  par('y', 8, 10, 'high'); par('y', 8, 11, 'door'); par('y', 8, 12, 'high'); for (let n = 13; n <= 15; n++) par('y', 8, n, 'high');
  for (let n = 10; n <= 15; n++) par('y', 16, n, n === 13 ? 'door' : 'high');                  // portão leste (y = 13)
  paredes = [...pw.values()]; CASA_EDIT.carregaCasa(); recalcParedes();   // carregaCasa: se o dono refez a casa no editor (F2), usa a planta dele
  SPAWN = { x: 7.0, y: 11.55 };
  montaMoveis(); CASA_EDIT.aplica(); SPAWN = CASA_EDIT.nascer(SPAWN); TERR.render();
}
function geraCena01Velha() {`);
corta('  // rua: ponto do Seu Valdir, guilda e mural', '}\nfunction itensCena(now) {', '');
troca('  out.push(...patioDesenha(now));\n', '');
corta('  patioTick(dt);', 'function prazoFinal()', '}\n');
// ambiente() (luz do dia por lugar e lâmpadas): o texto mora em mundo_mapa_ambiente.js
corta('function ambiente(now) {', '// ---- mapa da cena ----', fs.readFileSync('mundo_mapa_ambiente.js', 'utf8').split(String.fromCharCode(13)).join('').split(String.fromCharCode(10)).filter(l => !l.startsWith('//#')).join(String.fromCharCode(10)));
// PORTÃO DE ENROLAR (mundo_mapa_portao.js): desenho, colisão, cômodos, E a pé e de carro
troca('<script src="mundo_mapa_editor.js"></script>', '<script src="mundo_mapa_editor.js"></script><script src="mundo_mapa_portao.js"></script>');
troca('y + RP > b && y - RP < d) || bateMovel(x, y);', 'y + RP > b && y - RP < d) || bateMovel(x, y) || BATE_PORTAO(x, y);');
troca("const m = new Set(paredes.map(p => p.a + '|' + p.c + '|' + p.n)), sala = new Set([c0x + ',' + c0y]), fila", "const m = new Set(paredesLuz().map(p => p.a + '|' + p.c + '|' + p.n)), sala = new Set([c0x + ',' + c0y]), fila");
troca('  if (window.EDITA) out.push(...CASA_EDIT.overlay());', '  if (!window.OCULTA_PAREDES) out.push(...PORTAO.itens(now));\n  if (window.EDITA) out.push(...CASA_EDIT.overlay());');   // olho do editor (F2): portão escondido junto com as paredes
troca('if (CARROT.ocupado()) { CARROT.interage(); return; }', 'if (CARROT.ocupado()) { if (PORTAO.doCarro()) return; CARROT.interage(); return; }');
troca('CARROT.ocupado() ? CARROT.rotulo() :', 'CARROT.ocupado() ? (PORTAO.rotuloCarro() || CARROT.rotulo()) :');
troca('SPAWN = CASA_EDIT.nascer(SPAWN); TERR.render();', 'SPAWN = CASA_EDIT.nascer(SPAWN); PORTAO.liga(); TERR.render();');
// CAMA (mundo_mapa_cama.js) no lugar do colchão, no tamanho real (o faz_cama.mjs define as medidas); cabeceira ao fundo (vira 0), gira no editor
troca('<script src="mundo_mapa_portao.js"></script>', '<script src="mundo_mapa_portao.js"></script><script src="mundo_mapa_cama.js"></script>');
corta("  const colchao = movel({ x: 5.15, y: 11.35,", "  liga(colchao, ", "  const colchao = movel({ x: 5.15, y: 11.35, w: CAMA.tam(0)[0], d: CAMA.tam(0)[1], cama: true, vira: 0, altura: CAMA.ALTURA, partes: [] });\n");
troca('liga(colchao, 5.75, 11.9, 1.5, ', 'liga(colchao, 5.45, 11.65, 1.15, ');   // ponto de interação no meio da cama menor
troca('function desenhaMovel(m) {', 'function desenhaMovel(m) { if (m.cama) return CAMA.desenha(ctx, m);');
troca("'Um colchão fino no chão. O lençol ainda guarda a forma de quem dormiu mal.'", "'A cama de madeira. O lençol ainda guarda a forma de quem dormiu mal.'");
troca("'Descansar no colchão'", "'Descansar na cama'");
// DEITAR NA CAMA (mundo_mapa_deitar.js + folha de faz_deitar.mjs): anda até a beirada, deita, levanta; "Dormir" usa a mesma animação
troca('<script src="mundo_mapa_cama.js"></script>', '<script src="mundo_mapa_cama.js"></script><script src="mundo_mapa_deitar_folha.js"></script><script src="mundo_mapa_deitar.js"></script>');
troca('if (PERS.preso(P, now)) { dx = 0; dy = 0; run = false; } PERS.step(P, dx, dy, run, now);', 'if (DEITAR.passo(now, dx, dy)) { dx = 0; dy = 0; run = false; } else { if (PERS.preso(P, now)) { dx = 0; dy = 0; run = false; } PERS.step(P, dx, dy, run, now); }');
troca('lista.push({ d: hx + hy, jog: true, f: () => PERS.draw(ctx, P, hsx, hsy) });', 'lista.push(DEITAR.item() || { d: hx + hy, jog: true, f: () => PERS.draw(ctx, P, hsx, hsy) });');
troca('if (J.morto) return; if (CARROT.ocupado())', 'if (J.morto) return; if (DEITAR.interage()) return; if (CARROT.ocupado())');
troca("rot = typeof CARROT !== 'undefined' && CARROT.ocupado() ?", "rot = DEITAR.ativo() ? DEITAR.rotulo() : typeof CARROT !== 'undefined' && CARROT.ocupado() ?");
troca("[{ t: 'Dormir (pula a noite até as 6h)', f: dorme }, ", "[{ t: 'Dormir (pula a noite até as 6h)', f: dorme }, { t: 'Deitar um pouco', f: () => DEITAR.deitar(colchao) }, ");
troca("{ t: 'Dormir', f: () => { const dia = Math.floor(J.t / 1440); J.t = (h < 6 ? dia : dia + 1) * 1440 + 6 * 60; J.vida = 100; fecha(); dlgSeq([['', 'Você apaga no colchão fino. Quando abre os olhos, já é manhã, ' + horaTxt() + '.']]); } }", "{ t: 'Dormir', f: () => { fecha(); DEITAR.dormir(null, () => { const d = Math.floor(J.t / 1440); J.t = (h < 6 ? d : d + 1) * 1440 + 6 * 60; J.vida = 100; }, () => dlgSeq([['', 'Você apaga na cama. Quando abre os olhos, já é manhã, ' + horaTxt() + '.']])); } }");
// GUARDA-ROUPA (mundo_mapa_roupeiro.js, gerado por faz_roupeiro.mjs). Entra DEPOIS de todos os móveis: a posição salva de cada um é guardada pela ordem na lista
troca('<script src="mundo_mapa_deitar.js"></script>', '<script src="mundo_mapa_deitar.js"></script><script src="mundo_mapa_roupeiro.js"></script>');
troca("  liga(tad, 15.6, 14.7, 1.7, 'Falar com o Tadeu', falaTadeu);", "  liga(tad, 15.6, 14.7, 1.7, 'Falar com o Tadeu', falaTadeu);\n  movel({ x: 11.2, y: 14.07, w: ROUPEIRO.tam(1)[0], d: ROUPEIRO.tam(1)[1], arte: ROUPEIRO, vira: 1, nome: 'Guarda-roupa', altura: ROUPEIRO.ALTURA, partes: [] });\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.piso.tam(1)[0], d: BANHEIRO.piso.tam(1)[1], arte: BANHEIRO.piso, vira: 1, chao: true, ladrilho: true, bloq: false, banheiro: [0,0], nome: 'Piso do banheiro', altura: BANHEIRO.piso.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.tapete.tam(1)[0], d: BANHEIRO.tapete.tam(1)[1], arte: BANHEIRO.tapete, vira: 1, chao: true, bloq: false, banheiro: [0.45,0.6], nome: 'Tapete', altura: BANHEIRO.tapete.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.toalha.tam(1)[0], d: BANHEIRO.toalha.tam(1)[1], arte: BANHEIRO.toalha, vira: 1, chao: true, bloq: false, banheiro: [0.95,0.55], nome: 'Toalha caída', altura: BANHEIRO.toalha.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.chuveiro.tam(1)[0], d: BANHEIRO.chuveiro.tam(1)[1], arte: BANHEIRO.chuveiro, vira: 1, banheiro: [0.07,0.07], nome: 'Chuveiro', altura: BANHEIRO.chuveiro.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.pia.tam(0)[0], d: BANHEIRO.pia.tam(0)[1], arte: BANHEIRO.pia, vira: 0, banheiro: [0.07,0.6], nome: 'Pia', altura: BANHEIRO.pia.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.espelho.tam(0)[0], d: BANHEIRO.espelho.tam(0)[1], arte: BANHEIRO.espelho, vira: 0, bloq: false, banheiro: [0,0.63], nome: 'Espelho', altura: BANHEIRO.espelho.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.armario.tam(1)[0], d: BANHEIRO.armario.tam(1)[1], arte: BANHEIRO.armario, vira: 1, bloq: false, banheiro: [0.62,0], nome: 'Armário de remédios', altura: BANHEIRO.armario.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.vaso.tam(1)[0], d: BANHEIRO.vaso.tam(1)[1], arte: BANHEIRO.vaso, vira: 1, banheiro: [0.62,0.07], nome: 'Vaso sanitário', altura: BANHEIRO.vaso.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }\n  { const m = movel({ x: 0, y: 0, w: BANHEIRO.lixeira.tam(1)[0], d: BANHEIRO.lixeira.tam(1)[1], arte: BANHEIRO.lixeira, vira: 1, banheiro: [1.05,0.12], nome: 'Lixeira', altura: BANHEIRO.lixeira.ALTURA, partes: [] }); m.ativo = () => !!m.posto; }");
troca('if (m.cama) return CAMA.desenha(ctx, m);', 'if (m.cama) return CAMA.desenha(ctx, m); if (m.arte) return m.arte.desenha(ctx, m);');
// BANCADA DA OFICINA (mundo_mapa_bancada.js, gerado por faz_bancada.mjs): a do rádio, agora no tamanho certo; o ponto de interação fica na frente dela
troca('<script src="mundo_mapa_roupeiro.js"></script>', '<script src="mundo_mapa_roupeiro.js"></script><script src="mundo_mapa_bancada.js"></script>');
corta('  const bt = movel({ x: 13.8, y: 15.1,', '  liga(bt, ', "  const bt = movel({ x: 13.8, y: 15.1, w: BANCADA.tam(1)[0], d: BANCADA.tam(1)[1], arte: BANCADA, vira: 1, altura: BANCADA.ALTURA, partes: [] });\n");
troca('liga(bt, 14.7, 14.5, 1.7, ', 'liga(bt, 14.2, 15.65, 1.3, ');
// CÔMODA do quarto (duas gavetas) no lugar da bancada antiga (mesmos itens e mesmo lugar salvo: 'salvoComo' mantém o nome antigo no layout)
troca('<script src="mundo_mapa_bancada.js"></script>', '<script src="mundo_mapa_bancada.js"></script><script src="mundo_mapa_comoda.js"></script>');
corta('  const banc = movel({ x: 6.15, y: 10.15,', '  liga(banc, ', "  const banc = movel({ x: 6.15, y: 10.15, w: COMODA.tam(0)[0], d: COMODA.tam(0)[1], arte: COMODA, vira: 0, salvoComo: 'Mexer na bancada', nome: 'Cômoda', altura: COMODA.ALTURA, partes: [] });\n");
troca("liga(banc, 7.0, 10.9, 1.5, 'Mexer na bancada', bancadaQuarto);", "liga(banc, 6.6, 10.35, 1.1, 'Mexer na cômoda', bancadaQuarto);");
troca("dlg('', 'Na bancada: ' +", "dlg('', 'Na cômoda: ' +");
// AVISO DE COBRANÇA menor (dono, 2026-11-30): de 1,5 x 0,6 m para uma folha de 0,6 x 0,4 m
corta('  const aviso1 = movel(', '  liga(aviso1, ', "  const aviso1 = movel({ x: 5.3, y: 10.1, w: .25, d: .05, bloq: false, partes: [{ w: .25, d: .05, h: 13, z0: 42, cores: ['#e6e0cc', '#d4cdb4', '#bdb69d'], det: (g, pr, o) => { for (let k = 0; k < 3; k++) lin(g, '#55504a', pr(.04, .05, o.zt - 3 - k * 2.5), pr(.21, .05, o.zt - 3 - k * 2.5)); lin(g, '#c8332b', pr(.04, .05, o.zt - 10.5), pr(.21, .05, o.zt - 10.5)); } }] });\n");
troca('liga(aviso1, 5.6, 10.7, ', 'liga(aviso1, 5.43, 10.7, ');
// ORDEM entre o personagem e os móveis (ordemMoveis, em mundo_mapa_editor.js)
troca('out.push({ d: ajustaMuro(m, m.dd !== undefined ? m.dd : m.x + m.y + m.w), f: () => m.desenha(now) }); else out.push({ d: ajustaMuro(m, dMovel(m)), f: () => desenhaMovel(m) })', 'out.push({ d: ajustaMuro(m, m.dd !== undefined ? m.dd : m.x + m.y + m.w), movel: m, f: () => m.desenha(now) }); else out.push({ d: ajustaMuro(m, dMovel(m)), movel: m, f: () => desenhaMovel(m) })');
troca('[...antes, jog, ...depois].forEach((it, i) => {', 'ordemMoveis([...antes, jog, ...depois], jog, hx, hy).forEach((it, i) => {');
// BALDE da goteira tirado (dono, 2026-11-30: goteira só faz sentido com chuva). Marcado como excluído em vez de apagado da lista (o layout salvo usa a ordem)
troca('const balde = movel({ x: 7.35,', 'const balde = movel({ excluido: true, x: 7.35,');
// SOMBRA DO PERSONAGEM projetada do modelo 3D (mundo_mapa_sombra.js + dados de faz_sombra.mjs): no chão, antes de tudo o que está em pé
troca('<script src="mundo_mapa_comoda.js"></script>', '<script src="mundo_mapa_comoda.js"></script><script src="mundo_mapa_sombra_dados.js"></script><script src="mundo_mapa_sombra.js"></script>');
troca('ordemMoveis([...antes, jog, ...depois], jog, hx, hy).forEach((it, i) => {', 'SOMBRA.desenha(now); ordemMoveis([...antes, jog, ...depois], jog, hx, hy).forEach((it, i) => {');
// GELADEIRA nova (mundo_mapa_geladeira.js, gerado por faz_geladeira.mjs): tamanho real, no lugar do cubo branco; o ponto de interação fica na frente da porta
troca('<script src="mundo_mapa_comoda.js"></script>', '<script src="mundo_mapa_comoda.js"></script><script src="mundo_mapa_geladeira.js"></script>');
corta('  const gel = movel(', '  liga(gel, ', "  const gel = movel({ x: 8.3, y: 10.15, w: GELADEIRA.tam(0)[0], d: GELADEIRA.tam(0)[1], arte: GELADEIRA, vira: 0, altura: GELADEIRA.ALTURA, partes: [] });\n");
troca('liga(gel, 8.7, 11.2, 1.4, ', 'liga(gel, 8.85, 10.3, 1.15, ');
// CAIXAS DE PAPELÃO da oficina (faz_caixas.mjs): a pilha e a caixa solta, no lugar dos blocos antigos
troca('<script src="mundo_mapa_geladeira.js"></script>', '<script src="mundo_mapa_geladeira.js"></script><script src="mundo_mapa_pilha.js"></script><script src="mundo_mapa_caixa.js"></script>');
corta('  const cx1 = movel(', '  const cx2 = movel(', "  const cx1 = movel({ x: 14.0, y: 10.2, w: PILHA_CAIXAS.tam(1)[0], d: PILHA_CAIXAS.tam(1)[1], arte: PILHA_CAIXAS, vira: 1, altura: PILHA_CAIXAS.ALTURA, partes: [] });\n");
corta('  const cx2 = movel(', '  liga(cx1, ', "  const cx2 = movel({ x: 13.0, y: 10.25, w: CAIXA_SOLTA.tam(1)[0], d: CAIXA_SOLTA.tam(1)[1], arte: CAIXA_SOLTA, vira: 1, nome: 'Caixa', altura: CAIXA_SOLTA.ALTURA, partes: [] });\n");
troca('liga(cx1, 14.0, 11.5, 1.6, ', 'liga(cx1, 14.25, 10.75, 1.2, ');
// BANHEIRO (mundo_mapa_banheiro.js, de faz_banheiro.mjs): peças no FIM da lista; o editor monta no menor cômodo vazio (montaBanheiro)
troca('<script src="mundo_mapa_caixa.js"></script>', '<script src="mundo_mapa_caixa.js"></script><script src="mundo_mapa_banheiro.js"></script>');
troca('for (const m of MOVEIS) { if (m.ativo && !m.ativo()) continue; if (m.npc)', 'for (const m of MOVEIS) { if ((m.ativo && !m.ativo()) || m.chao) continue; if (m.npc)');
// ---- EDITAÇÕES À MÃO que estavam só no mundo_mapa.html (2026-12-05): trazidas para o gerador,
// para o `node faz_mundo_mapa.mjs` reproduzir o jogo atual sem perder nada ----
// (1) olho do editor (F2) que esconde as paredes — o botão vive em mundo_mapa_editor.js
// (o \n no fim é obrigatório: o comentário // iria engolir o `const o = ...` da mesma linha)
troca("const itemPeca = (nm, X, Y, d, atras, miolo, faixa, dono) => { const o0 = peca(nm); if (!o0) return;", "const itemPeca = (nm, X, Y, d, atras, miolo, faixa, dono) => { if (window.OCULTA_PAREDES) return; const o0 = peca(nm); if (!o0) return;   // olho do editor (F2): paredes escondidas\n ");
// (2) olho do editor (F2) que esconde os móveis (as pessoas continuam)
troca('for (const m of MOVEIS) { if ((m.ativo && !m.ativo()) || m.chao) continue; if (m.npc)', 'for (const m of MOVEIS) { if ((m.ativo && !m.ativo()) || m.chao) continue; if (window.OCULTA_MOVEIS && (!m.npc || m.carro)) continue; /* olho do editor (F2): móveis escondidos (as pessoas continuam) */ if (m.npc)');
// (3) a pé, o personagem não atravessa quem está lutando (LUTA.corpo, em luta.js)
troca('&& !CARROT.bate(x, y); if (livre(nx, ny)) { hx = nx; hy = ny; }', '&& !CARROT.bate(x, y) && !LUTA.corpo(x, y); if (livre(nx, ny)) { hx = nx; hy = ny; }');
troca('SOMBRA.desenha(now);', 'CHAO_ITENS(); SOMBRA.desenha(now);');
// INTERAÇÕES COM O MOUSE (mundo_mapa_clique.js): clique no lugar do E; as dicas na tela falam em clique
troca('<script src="luta.js"></script>', '<script src="luta.js"></script><script src="mundo_mapa_clique.js"></script>');
troca('rot = DEITAR.ativo() ?', "rot = (typeof CLIQUE !== 'undefined' && CLIQUE.sobre()) || (DEITAR.ativo() ?");
troca(": typeof CARROT !== 'undefined' ? CARROT.rotulo() : '', obj", ": typeof CARROT !== 'undefined' ? CARROT.rotulo() : ''), obj");
troca("el('dica').textContent = 'E · ' + rot;", "el('dica').textContent = 'Clique · ' + rot;");
troca('<div id="dc">E · continuar</div>', '<div id="dc">Clique · continuar</div>');
troca('Shift: liga/desliga correr · E: pegar · ', 'Shift: liga/desliga correr · Clique: interagir e socar · ');
// ALCANCE curto (alcanceDe) também no E e na dica; entrar/sair do carro anunciado com E
troca('function interPerto() { let b = null, bd = 1e9; for (const a of INTER) { if (a.ativo && !a.ativo()) continue; const d = Math.hypot(hx - a.x, hy - a.y); if (d < a.r && d < bd) { bd = d; b = a; } } return b; }', 'function interPerto() { let b = null, bd = 1e9; for (const a of INTER) { if (a.ativo && !a.ativo()) continue; const d = alcanceDe(a); if (d !== null && d < bd) { bd = d; b = a; } } return b; }');
troca('function itemPerto() { let b = null, bd = .9;', 'function itemPerto() { let b = null, bd = .6;');
troca("el('dica').textContent = 'Clique · ' + rot;", "el('dica').textContent = (typeof CARROT !== 'undefined' && rot === CARROT.rotulo() ? 'E · ' : 'Clique · ') + rot;");
troca('Clique: interagir e socar · ', 'Clique no chão: andar até lá · Clique: interagir e socar · E: carro · ');
// ANDAR ATÉ O CLIQUE (2026-12-12): sem tecla/joystick, a direção vem do destino do clique no chão
// (CLIQUE.passo, em mundo_mapa_clique.js); tecla/joystick cancela o destino. O `run` continua
// saindo de dx/dy, então Shift/CORRE_ON e o CORRE_MOVEU funcionam igual andando até o clique.
troca("let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), run = (dx || dy) ? (CORRE_MOVEU = true, CORRE_ON) : (CORRE_MOVEU && (CORRE_ON = false, CORRE_MOVEU = false), false);",
  "let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);\n  if (dx || dy) { if (typeof CLIQUE !== 'undefined') CLIQUE.cancela(); } else if (typeof CLIQUE !== 'undefined') { const a = CLIQUE.passo(dt); if (a) { dx = a[0]; dy = a[1]; } }\n  let run = (dx || dy) ? (CORRE_MOVEU = true, CORRE_ON) : (CORRE_MOVEU && (CORRE_ON = false, CORRE_MOVEU = false), false);");
troca('CHAO_ITENS(); SOMBRA.desenha(now);', 'CHAO_ITENS(); if (typeof CLIQUE !== "undefined") CLIQUE.marca(now); SOMBRA.desenha(now);');   // anel do destino no chão, antes dos móveis/personagens
// TELHADO (mundo_mapa_telhado.js): desenhado depois da luz da cena; o estilo é escolhido no editor e fica com a casa
troca('<script src="mundo_mapa_banheiro.js"></script>', '<script src="mundo_mapa_banheiro.js"></script><script src="mundo_mapa_telhado.js"></script>');
troca('ctx.restore(); ambiente(now);', 'ctx.restore(); ambiente(now); TELHADO.desenha();');
// CELULAR (mundo_mapa_celular.js + folhas de faz_celular.mjs): botão, tela grande e ligação
troca('<script src="carro_mapa.js"></script>', '<script src="carro_mapa.js"></script><script src="mundo_mapa_celular_folha.js"></script><script src="mundo_mapa_celular_mao.js"></script><script src="mundo_mapa_celular.js"></script>');
// ABERTURA E 1ª MISSÃO (mundo_mapa_missao1.js): roteiro do dono
troca('<script src="mundo_mapa_celular.js"></script>', '<script src="mundo_mapa_celular.js"></script><script src="mundo_mapa_missao1.js"></script>');
// MAPA NA TELA COM ROTA (mundo_mapa_minimapa.js)
troca('<script src="mundo_mapa_missao1.js"></script>', '<script src="mundo_mapa_missao1.js"></script><script src="mundo_mapa_minimapa.js"></script>');
// FARÓIS DO CARRO (mundo_mapa_farol.js)
troca('<script src="mundo_mapa_minimapa.js"></script>', '<script src="mundo_mapa_minimapa.js"></script><script src="mundo_mapa_farol.js"></script>');
// TRÂNSITO (mundo_mapa_transito.js; os desenhos vêm de faz_transito.mjs)
troca('<script src="mundo_mapa_farol.js"></script>', '<script src="mundo_mapa_farol.js"></script><script src="mundo_mapa_transito_folha.js"></script><script src="mundo_mapa_transito.js"></script>');
// MOTORISTA QUE DESCE PARA BRIGAR (mundo_mapa_motorista.js; faz_grito.mjs e faz_roubo.mjs geram os desenhos)
troca('<script src="mundo_mapa_transito.js"></script>', '<script src="mundo_mapa_transito.js"></script><script src="mundo_mapa_grito_folha.js"></script><script src="mundo_mapa_motorista.js"></script>');
// ---- CELULAR (2026-12-05): adaptação para tela de toque, sem mexer no desktop ----
// Tudo aqui é injetado pelo gerador no mundo_mapa.html (nunca editado à mão).
// (2026-12-05, orientação) Antes tudo era gated por @media (max-width:760px): ao
// girar o celular para paisagem a largura passa de 760px (ex.: 844px) e os
// controles sumiam. Agora a regra é "aparelho de toque" (pointer:coarse ou
// any-pointer:coarse), que vale em retrato e em paisagem e não vale no desktop
// com mouse/teclado. O mundo_mapa_mobile.js ainda reforça com a classe `toque`
// no <html> e reavalia em resize/orientationchange.
// Regra de ouro: nenhuma regra fora dessas mídias de toque muda no desktop.
// O joystick e os botões vivem em mundo_mapa_mobile.js e reaproveitam `keys` (WASD),
// interagir() (E/clique) e LUTA.soco() (Q) — nenhum sistema novo de movimento.
troca('<meta name="viewport" content="width=device-width,initial-scale=1">', '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">');
troca('</style>', `
/* ---- celular: só vale em aparelho de toque (pointer:coarse); no desktop nada muda ---- */
#toque{display:none;position:fixed;inset:0;z-index:20;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
html.toque #toque{display:block}
#tq-joy{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));width:124px;height:124px;border-radius:50%;background:rgba(20,16,12,.45);border:2px solid rgba(255,215,106,.5);pointer-events:auto;touch-action:none}
#tq-knob{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,215,106,.85);border:2px solid #5a4630}
#tq-acoes{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;width:158px;pointer-events:auto}
#tq-acoes button{border:2px solid #5a4630;border-radius:50%;background:rgba(58,48,40,.85);color:#eee;font:700 12px system-ui;cursor:pointer;touch-action:manipulation}
#tq-agir{width:64px;height:64px;font-size:13px;border-color:#ffd76a!important;background:rgba(90,70,48,.9)!important}
#tq-soco{width:56px;height:56px}
#tq-corre{width:48px;height:48px}
#tq-corre.on{border-color:#ffd76a;background:#5a4630}
#tq-zm,#tq-zp{width:44px;height:44px;font-size:18px}
@media (pointer:coarse),(any-pointer:coarse){
  html,body{overscroll-behavior:none}
  canvas{touch-action:none}
  #ui{display:none}
  #hud{left:8px;top:8px;width:min(46vw,168px);padding:6px 8px;font-size:11px}
  #hud .barra{grid-template-columns:30px 1fr 22px;font-size:11px}
  #hud #hora,#hud #grana{font-size:11px}
  #hud #obj{font-size:10px}
  #hud #novo{font-size:11px;padding:5px}
  #painel{right:3vw;top:8px;width:min(94vw,320px);max-height:52vh}
  #inv{bottom:138px;gap:4px;padding:4px}
  #inv .slot{width:34px;height:34px}
  #inv .slot .n{font-size:8px}
  #inv .slot .q{font-size:10px}
  #dica{bottom:186px;max-width:92vw;text-align:center;font-size:13px;padding:6px 10px}
  #aviso{top:58px;max-width:92vw;text-align:center;font-size:13px}
  #dlg{bottom:196px;width:min(680px,94%);max-height:38vh;overflow:auto;font-size:15px;padding:10px 12px}
  #dops button{min-height:44px;font-size:15px}
  #morte{font-size:24px}
  #cel-botao{left:auto!important;right:10px!important;top:10px!important;bottom:auto!important}
  #mapa-mini{left:auto!important;right:10px!important;top:64px!important;bottom:auto!important;width:64px!important;height:64px!important}
  #toque{display:block}
}
@media (pointer:coarse) and (max-height:520px),(any-pointer:coarse) and (max-height:520px){
  #tq-acoes{width:150px;gap:6px}
  #tq-agir{width:56px;height:56px}
  #tq-soco{width:48px;height:48px}
  #tq-corre{width:54px;height:42px;font-size:10px}
  #tq-zm,#tq-zp{width:38px;height:38px;font-size:16px}
  /* paisagem: a tela é larga e o inventário centralizado (276px) não encosta no
     joystick (esquerda) nem nos botões (direita), então ele pode descer até a
     borda inferior; a dica e o diálogo sobem junto, um acima do outro */
  #inv{bottom:calc(8px + env(safe-area-inset-bottom,0px))}
  #inv .slot{width:30px;height:30px}
  #dica{bottom:calc(54px + env(safe-area-inset-bottom,0px))}
  #dlg{bottom:calc(94px + env(safe-area-inset-bottom,0px));max-height:44vh}
}
/* paisagem estreita (largura < 620px): o inventário centralizado encostaria nos
   botões da direita, então volta para a posição alta anterior só nesse caso */
@media (pointer:coarse) and (max-height:520px) and (max-width:619px),(any-pointer:coarse) and (max-height:520px) and (max-width:619px){
  #inv{bottom:118px}
  #dica{bottom:158px}
  #dlg{bottom:168px}
}
</style>`);
troca('<div id="painel"></div>', `<div id="painel"></div>
<div id="toque"><div id="tq-joy"><div id="tq-knob"></div></div><div id="tq-acoes"><button id="tq-agir" type="button">AGIR</button><button id="tq-soco" type="button">SOCAR</button><button id="tq-corre" type="button">CORRER</button><button id="tq-zp" type="button" aria-label="Aproximar o zoom">+</button><button id="tq-zm" type="button" aria-label="Afastar o zoom">−</button></div></div>`);
troca('<script src="mundo_mapa_clique.js"></script>', '<script src="mundo_mapa_clique.js"></script><script src="mundo_mapa_mobile.js"></script>');
if (falhou) { console.log(falhou + ' trocas falharam; mundo_mapa.html NÃO escrito'); process.exit(1); }
fs.writeFileSync('mundo_mapa.html', s.replace(/\n/g, '\r\n'));
console.log('mundo_mapa.html escrito', s.length, 'bytes');
