// carro_teste.js: tira o câmbio. Tecla para onde o carro NÃO aponta: freia; se continuar apertando, depois de parar o carro dá ré (fica virado ao contrário, vai para o lado da tecla). Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (!s.includes('trocaMarcha')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
const i0 = s.indexOf("  const MARCHAS = ["), i1 = s.indexOf("    const a = ANG[c.dir] * Math.PI / 180, m = c.v * dt");
if (i0 < 0 || i1 < 0) throw new Error('bloco não achado');
const novo = `  function dirige(dt) {
    const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), agora = performance.now();
    let acel = false, freia = !!keys.Space;
    const passos = alvo => ((alvo - c.dir + 24) % 16) - 8;   // -8..7: passos de giro até o alvo (sinal = lado)
    const gira = f => { if (f !== 0 && agora - c.tGiro >= TURNO_MS) { c.tGiro = agora; c.lado = f > 0 ? 1 : -1; c.dir = (c.dir + c.lado + 16) % 16; c.rumo = ANG[c.dir]; c.v *= PERDA_PASSO; } c.alvo = c.dir; };
    if (dx || dy) {
      const nome = dy < 0 ? (dx < 0 ? 'NW' : dx > 0 ? 'NE' : 'N') : dy > 0 ? (dx < 0 ? 'SW' : dx > 0 ? 'SE' : 'S') : dx < 0 ? 'W' : 'E', atual = NOMES_DIR[(c.teclaAlvo || 0) / 2] || 'S';
      if (nome.length === 2) c.diagEm = agora;
      if (!(nome.length === 1 && atual.length === 2 && atual.includes(nome) && agora - c.diagEm < 150)) c.teclaAlvo = NOMES_DIR.indexOf(nome) * 2;   // soltar uma das duas teclas da diagonal quase junto não muda o alvo
      if (!c.re) {
        const f = passos(c.teclaAlvo);
        if (Math.abs(f) <= 4) { gira(f); acel = true; }   // tecla para a frente (até 90° de cada lado): vira e acelera
        else { freia = true; if (c.v <= .05) c.re = true; }   // tecla para trás: freia; parado e ainda apertando, passa a dar ré
      } else {
        const f = passos((c.teclaAlvo + 8) % 16);   // em ré o carro fica virado ao contrário da tecla
        if (Math.abs(f) <= 4) { gira(f); acel = true; }
        else { freia = true; if (c.v >= -.05) c.re = false; }   // tecla para a frente do carro: freia e depois segue em frente
      }
    } else if (Math.abs(c.v) < .05) c.re = false;
    if (acel) c.v = c.re ? Math.max(VRE, Math.min(0, c.v) - ACEL_M * .7 * dt) : Math.min(VMAX, Math.max(0, c.v) + ACEL_M * dt);
    else if (!freia) c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - ATRITO * dt);
    if (freia) c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - FREIO * dt);
`;
s = s.slice(0, i0) + novo + s.slice(i1);
const i2 = s.indexOf("    if ((!acel) && Math.abs(c.v) < .05"); if (i2 < 0) throw new Error('trava8 não achada');
s = s.replace(/    if \(c\.estado === 'dentro'\) \{ if \(e\.code === 'ShiftLeft'[^\n]*\n/, '');
rep(" c.v = 0; c.marcha = 'P'; atualizaPainel();", " c.v = 0; c.re = false;");
rep(" c.marcha = 'D'; c.v = 0; c.ultD = now; atualizaPainel();", " c.re = false; c.v = 0; c.ultD = now;");
rep("if (c.on === false || c.estado !== 'dentro') atualizaPainel();\n    ", "");
rep(" api.escondido = false; atualizaPainel(); }", " api.escondido = false; }");
rep("marcha: 'D', ", "re: false, ");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
