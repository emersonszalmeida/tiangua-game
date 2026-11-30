// luta.js (era luta_teste.js): vira o módulo de luta do JOGO. Lutadores criados por LUTA.cria(); sem os bonecos de treino/civil/tecla B; quem morre fica morto; cada um pode ter cor da camiseta.
import fs from 'node:fs';
let s = fs.readFileSync('luta.js', 'utf8');
if (s.includes('function cria(')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("// TESTE de luta (só em mundo_sprites.html). Clique esquerdo", "// LUTA do jogo. Clique esquerdo");
rep("; B = traz os 3 inimigos de treino (e um civil) para perto de você. Bateu num", ". Lutadores são criados com LUTA.cria({x, y, dir, cor, hostil, morre}) pelas cenas. Bateu num");
rep("  const inimigo = novo(true, 'SW'), inimigo2 = novo(true, 'S'), inimigo3 = novo(true, 'W'), civil = novo(false, 'SE'), todos = [inimigo, inimigo2, inimigo3, civil], rivais = [inimigo, inimigo2, inimigo3];",
    "  const todos = [], rivais = [];   // todos = quem existe; rivais = os hostis\n  function cria(o) { const f = novo(o.hostil !== false, o.dir || 'S'); f.x = o.x; f.y = o.y; f.cor = o.cor || null; f.id = o.id || null; f.morre = o.morre || null; f.renasce = !!o.renasce; f.posto = true; todos.push(f); if (f.hostil) rivais.push(f); return f; }\n  function limpa() { todos.length = 0; rivais.length = 0; atacante = null; }\n  function provoca(now) { for (const r of rivais) if (vivo(r)) PERS.combate(r.P, now); }   // a gangue inteira entra na briga");
// o 'atacante' é declarado depois de limpa(): usa var-like hoisting seguro (let abaixo) -> mover declaração
rep("  let atacante = null, proxTurno = 0, giro = 0, proxGiro = 0;", "  atacante = null; let proxTurno = 0, giro = 0, proxGiro = 0;");
rep("  const vivo = f => !f.P.dieT0;", "  let atacante = null;\n  const vivo = f => !f.P.dieT0;");
// remove traz() e o boneco
const a0 = s.indexOf("  function traz() {"), a1 = s.indexOf("  // mx, my: ponto clicado");
if (a0 < 0 || a1 < 0) throw new Error('traz não achada'); s = s.slice(0, a0) + s.slice(a1);
rep("    if (!inimigo.posto) traz();\n", "");
rep("      if (f.P.dieT0 && now - f.morreuEm > RENASCE_MS) { PERS.revive(f.P); f.vida = VIDA; }", "      if (f.P.dieT0 && !f.avisouMorte) { f.avisouMorte = true; if (f.morre) f.morre(f); }\n      if (f.P.dieT0 && f.renasce && now - f.morreuEm > RENASCE_MS) { PERS.revive(f.P); f.vida = VIDA; f.avisouMorte = false; }");
rep("for (const f of todos) { PERS.revive(f.P); f.vida = VIDA; f.P.combT0 = 0; } P.combT0 = 0; }", "P.combT0 = 0; }");
// desenho com cor
rep("      PERS.draw(ctx, f.P, sx, sy);\n", "      if (f.cor) desenhaCor(f, sx, sy); else PERS.draw(ctx, f.P, sx, sy);\n");
rep("  function itens(now) {", `  function desenhaCor(f, sx, sy) {   // mesmo recolorir da camiseta usado nos NPCs (desenhaNpc)
    NPCG.clearRect(0, 0, 200, 200); NPCG.save(); NPCG.translate(100, 170); PERS.draw(NPCG, f.P, 0, 0); NPCG.restore();
    const im = NPCG.getImageData(0, 0, 200, 200), p = im.data; for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; for (let k = 0; k < 3; k++) { const o = CAMISA[k]; if (Math.abs(p[i] - o[0]) < 3 && Math.abs(p[i + 1] - o[1]) < 3 && Math.abs(p[i + 2] - o[2]) < 3) { p[i] = f.cor[k][0]; p[i + 1] = f.cor[k][1]; p[i + 2] = f.cor[k][2]; break; } } }
    NPCG.putImageData(im, 0, 0); ctx.drawImage(NPCCV, Math.round(sx - 100), Math.round(sy - 170));
  }
  function itens(now) {`);
rep("  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat) traz(); });\n", "");
rep("  return { soco, itens, boneco: inimigo, inimigos: rivais, civil };", "  return { soco, itens, cria, limpa, provoca, todos, rivais, vivo };");
rep("function soco(now, mx, my) { if (P.punchT0", "function soco(now, mx, my) { if (J.morto || (typeof D !== 'undefined' && D.ativo) || (typeof CARROT !== 'undefined' && CARROT.ocupado())) return; if (P.punchT0");
fs.writeFileSync('luta.js', s); console.log('ok');
