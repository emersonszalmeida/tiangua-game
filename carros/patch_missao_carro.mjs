// mundo_cena.js: o Seu Valdir passa a morar do outro lado da cidade (mapa 64x64: rua lateral até o sul + estrada leste); o Tadeu empresta o carro com a condição de devolver; a Guilda do Cano pode ser enfrentada (luta). Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('mundo_cena.js', 'utf8');
if (s.includes('function criaGuardas')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 80)); s = s.replace(a, () => b); };

// ---- objetivo ----
rep("if (J.q === 'corre') return 'Entregar a caixa de peças ao Seu Valdir (rua lateral, ao norte)';", "if (J.q === 'corre') return 'Entregar a caixa de peças ao Seu Valdir: fim da rua lateral (sul), depois a estrada leste. Use o carro do Tadeu (na rua, em frente ao portão)';");
rep("if (J.q === 'fim') return J.divida > 0 ?", "if (J.q === 'fim' && J.f.carro && !J.f.carroOk) return 'Devolver o carro do Tadeu na rua em frente ao portão da oficina';\n  if (J.q === 'fim') return J.divida > 0 ?");

// ---- Tadeu ----
rep("Ainda com a caixa na mão? O Valdir espera na rua lateral, lá em cima. Vai antes de a rua encher.", "Ainda com a caixa na mão? O Valdir espera do outro lado da cidade, no fim da estrada leste. O carro tá na rua, na frente do portão. Vai antes de a rua encher.");
rep("tem que chegar no Seu Valdir, na rua lateral, ali em cima. Ele paga R$ 50 na entrega.", "tem que chegar no Seu Valdir, que mora do outro lado da cidade: desce a rua lateral até o fim e pega a estrada leste. Ele paga R$ 50 na entrega.");
rep("dlgSeq([['Tadeu', fala], ['', 'O Tadeu entrega uma caixa pesada, lacrada com fita amarela.']], () => { if (!temItem('caixa')) daItem('caixa'); aviso('Pegou: Caixa de peças'); desenhaHud(true); }); }",
    "dlgSeq([['Tadeu', fala], ['', 'O Tadeu entrega uma caixa pesada, lacrada com fita amarela.'], ['Tadeu', 'O Valdir mora do outro lado da cidade, é longe demais pra ir a pé. Leva o meu carro, tá na rua na frente do portão. Mas olha: me traz ele inteiro e de volta aqui na frente da oficina. Esse carro é o meu ganha-pão.'], ['', 'O Tadeu joga a chave pra você. Chegue perto do carro e aperte E para entrar.']], () => { if (!temItem('caixa')) daItem('caixa'); J.f.carro = 1; if (typeof CARROT !== 'undefined') CARROT.disponivel = true; aviso('Pegou: Caixa de peças e a chave do carro'); desenhaHud(true); }); }");
rep("  if (J.q === 'fim') return dlgSeq([['Tadeu', 'O Valdir já me avisou que a caixa chegou.",
    `  if (J.q === 'fim' && J.f.carro && !J.f.carroOk) {   // a condição do empréstimo: devolver o carro
    if (!carroNaOficina()) return dlgSeq([['Tadeu', 'Cadê o meu carro? Traz ele aqui na frente do portão e a gente conversa.']]);
    J.f.carroOk = 1; if (typeof CARROT !== 'undefined') CARROT.disponivel = false;
    const bonus = J.f.usouCarro; if (bonus) { J.grana += 20; aviso('+ R$ 20'); } desenhaHud(true);
    return dlgSeq([['Tadeu', bonus ? 'Trouxe inteiro, hein? Valeu. Toma R$ 20 pra gasolina.' : 'Tá aí o carro, e nem usou. Cada um com seu jeito. Valeu por trazer a caixa.'], ...(J.f.matou ? [['Tadeu', 'Ouvi dizer que dois da Guilda do Cano ficaram pelo caminho. Isso não vai ficar barato. Passa uns dias sem aparecer pro lado de lá.']] : [])]);
  }
  if (J.q === 'fim') return dlgSeq([['Tadeu', 'O Valdir já me avisou que a caixa chegou.`);

// ---- Valdir ----
rep("  if (J.f.marcado) linhas.push(['Seu Valdir', 'Ouvi dizer que a guilda ficou de olho em você. Cuida desse pedaço pra não trazer problema pra cá.']);",
    "  if (J.f.matou) linhas.push(['Seu Valdir', 'Vi o que aconteceu lá fora: dois da Guilda do Cano no chão. Isso vai dar problema, e não é só pra você. Toma o dinheiro e some uns dias.']);\n  else if (J.f.marcado) linhas.push(['Seu Valdir', 'Ouvi dizer que a guilda ficou de olho em você. Cuida desse pedaço pra não trazer problema pra cá.']);");
rep("function encontro() {\n  dlg('Capanga da Guilda',", "function encontro() {\n  if (J.f.briga) return dlgSeq([['', 'Os dois da Guilda do Cano ainda estão de pé entre você e o Seu Valdir.']]);\n  dlg('Capanga da Guilda',");
rep("    { t: 'Voltar depois', f: () => { } }]);\n}\nfunction consertoValdir", "    { t: 'Partir pra cima', f: briga },\n    { t: 'Voltar depois', f: () => { } }]);\n}\n"
  + `// ---- a luta contra a Guilda do Cano ----
const COR_G = { g1: [hexRgb('#9a2f2f'), hexRgb('#4a1717'), hexRgb('#762424')], g2: [hexRgb('#4c5262'), hexRgb('#262a34'), hexRgb('#3a3f4d')] };
const POS_G = { g1: [54.4, 57.0, 53.0, 55.4], g2: [53.4, 58.0, 53.0, 60.0] };   // [x, y] de guarda; [x, y] depois de liberar
function criaGuardas(provoca) {
  const now = performance.now(); for (const id of ['g1', 'g2']) LUTA.cria({ id, x: POS_G[id][0], y: POS_G[id][1], dir: 'W', cor: COR_G[id], morre: () => { if (!LUTA.rivais.some(r => LUTA.vivo(r))) vitoriaGuilda(); } });
  if (provoca) LUTA.provoca(now);
}
function briga() { J.f.briga = 1; dlgSeq([['', 'Você não aceita a taxa. Os dois fecham o punho e vêm pra cima.']], () => criaGuardas(true)); }
function vitoriaGuilda() { const f = J.f; f.matou = 1; f.liberado = 1; dlgSeq([['', 'Os dois da Guilda do Cano ficam no chão. A rua cai num silêncio esquisito. O caminho até o Seu Valdir está livre.']]); }
function carroNaOficina() { if (typeof CARROT === 'undefined') return true; const c = CARROT.car; return c.on && c.estado === 'parado' && Math.hypot(c.x - 19.0, c.y - 16.4) < 5; }
function carroBloqueado(x, y) {   // o carro não passa por cima de quem está na estrada
  const perto = (a, b, r) => Math.hypot(x - a, y - b) < r;
  if (perto(58.75, 55.25, 1.1)) return true;
  if (!J.f.briga && guardado()) return perto(POS_G.g1[0], POS_G.g1[1], 1.2) || perto(POS_G.g2[0], POS_G.g2[1], 1.2);
  return LUTA.todos.some(f => LUTA.vivo(f) && perto(f.x, f.y, 1.0));
}
function consertoValdir`);

// ---- cenário: Valdir e a guilda no fim da estrada ----
rep("const mesa = movel({ x: 20.2, y: 3.8, w: 1.2, d: .75,", "const mesa = movel({ x: 58.4, y: 56.0, w: 1.2, d: .75,");
rep("const vald = { x: 20.55, y: 3.05, w: .5, d: .5, bloq: true, npc: true, desenha: now => desenhaNpc('valdir', 20.8, 3.3,", "const vald = { x: 58.5, y: 55.0, w: .5, d: .5, bloq: true, npc: true, desenha: now => desenhaNpc('valdir', 58.75, 55.25,");
rep("liga(mesa, 20.8, 4.5, 2.0, 'Falar com o Seu Valdir', falaValdir);", "liga(mesa, 58.9, 57.0, 2.0, 'Falar com o Seu Valdir', falaValdir);");
const g0 = s.indexOf("    for (const [id, x0, y0, x1, y1, cor, nome] of [['g1', 19.2, 6.0"), g1 = s.indexOf("  const mural = movel(");
if (g0 < 0 || g1 < 0) throw new Error('guardas não achados');
s = s.slice(0, g0) + `    for (const id of ['g1', 'g2']) {   // os dois da Guilda do Cano: barram a estrada até você pagar/mostrar a chave; na briga viram lutadores (LUTA)
    const [x0, y0, x1, y1] = POS_G[id], cor = COR_G[id], travado = () => J.q === 'corre' && !J.f.liberado && J.f.corre !== 'negociou', px = () => travado() ? x0 : x1, py = () => travado() ? y0 : y1;
    const m = { get x() { return px() - .25; }, get y() { return py() - .25; }, w: .5, d: .5, bloq: true, npc: true, ativo: () => !J.f.briga && !(J.f.corre === 'negociou' && J.q === 'corre') && J.q !== 'fim', desenha: now => desenhaNpc(id, px(), py(), cor, now) }; MOVEIS.push(m);
  }
` + s.slice(g1);
// ---- mapa: estrada e casas no fim ----
rep("  reta(16, 13, 17, 13);     // da porta do portão até a rua", "  reta(16, 13, 17, 13);     // da porta do portão até a rua\n  reta(20, 57, 62, 58);     // a estrada leste: sai do fim da rua lateral (sul) até o ponto do Seu Valdir");
rep("  reserva(19, 3, 22, 6); reserva(16, 16, 18, 19);", "  reserva(19, 3, 22, 6); reserva(16, 16, 18, 19);\n  casa(54, 50, 4, 4, 'S', 56, [56, 54, 56, 56]);   // casas do ponto do Seu Valdir (só cenário)\n  casa(60, 50, 3, 4, 'S', 61, [61, 54, 61, 56]);\n  reserva(18, 56, 63, 59);");
// ---- ritmo: carro, encontro com a guilda, guardas depois de carregar ----
rep("  const dv = Math.hypot(hx - 20.8, hy - 4.6); if (dv > 4.4) encDentro = false;\n  if (guardado() && !encDentro && dv < 3.3) { encDentro = true; encontro(); }",
    "  const dv = Math.hypot(hx - 54.0, hy - 57.6); if (dv > 4.4) encDentro = false;\n  if (J.f.briga && !J.f.liberado && LUTA.todos.length === 0) criaGuardas(false);   // carregou o jogo no meio da briga: os dois voltam de pé\n  if (guardado() && !J.f.briga && !encDentro && dv < 2.8 && !CARROT.ocupado()) { encDentro = true; encontro(); }");
rep("function cenaTick(dt) {\n", "function cenaTick(dt) {\n  carroTick();\n");
rep("// ---- ritmo da cena ----", `// ---- o carro do Tadeu: estaciona em frente ao portão e só abre depois do empréstimo; guarda onde você deixou ----
function carroTick() {
  if (typeof CARROT === 'undefined') return; const c = CARROT.car;
  if (!c.on) { const p = J.f.cp || [19.0, 16.4, 0]; CARROT.poeEm(p[0], p[1], p[2]); CARROT.disponivel = !!J.f.carro && !J.f.carroOk; }
  if (c.estado === 'dentro') J.f.usouCarro = 1;
  if (c.estado === 'parado') J.f.cp = [Math.round(c.x * 100) / 100, Math.round(c.y * 100) / 100, c.dir];
}
// ---- ritmo da cena ----`);
fs.writeFileSync('mundo_cena.js', s);
// carro.js: não passa por cima de NPCs (a cena define carroBloqueado)
let c = fs.readFileSync('carro.js', 'utf8');
const A = "!objetos.some(o => bateArv(o, x, y)) && !bateParede(x, y); } catch (e) { return true; } }";
if (!c.includes(A)) throw new Error('pontoLivre do carro não achado');
c = c.replace(A, "!objetos.some(o => bateArv(o, x, y)) && !bateParede(x, y) && !(typeof carroBloqueado === 'function' && carroBloqueado(x, y)); } catch (e) { return true; } }");
fs.writeFileSync('carro.js', c);
let m = fs.readFileSync('faz_mundo.mjs', 'utf8'); m = m.replace("troca('const M = 24, NOMES', 'const M = 32, NOMES');", "troca('const M = 24, NOMES', 'const M = 64, NOMES');"); fs.writeFileSync('faz_mundo.mjs', m);
console.log('ok');
