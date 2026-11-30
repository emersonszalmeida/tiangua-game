// carro.js (era carro_teste.js): vira o módulo do carro do JOGO. Sem teclas C/V; E é tratado por interagir() do jogo (CARROT.interage); o carro é colocado pelas cenas (poeEm) e só entra quem recebeu a chave (disponivel). Colisão do personagem a pé com o carro (bate).
import fs from 'node:fs';
let s = fs.readFileSync('carro.js', 'utf8');
if (s.includes('function interage')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
const i0 = s.indexOf("  addEventListener('keydown', e => {"), i1 = s.indexOf("  function itens(now) {");
if (i0 < 0 || i1 < 0) throw new Error('handler não achado');
const novo = `  const ENTRA_MAX = 3.2;   // casas do centro do carro: de mais longe o E não pega o carro
  function perto() { return c.on && c.estado === 'parado' && c.disp && Math.hypot(hx - c.x, hy - c.y) <= ENTRA_MAX; }
  const ocupado = () => c.on && c.estado !== 'parado';
  function rotulo() { if (c.estado === 'dentro') return c.pass ? 'Descer do carro' : 'Descer do carro (carro parado)'; if (c.estado === 'indo') return 'Cancelar'; return perto() ? 'Entrar no carro' : ''; }
  function interage() {
    if (!c.on) return false; const now = performance.now();
    if (c.estado === 'parado') {
      if (!perto()) return false;
      c.estado = 'indo'; c.ini = now; c.ult = now; const de = emMetros(hx - c.x, hy - c.y); c.pass = de[0] < -.3; c.rota = rotaAteAPorta(de, [(c.pass ? -1 : 1) * META.entrar.raiz[0][0], META.entrar.raiz[0][1]]);   // anda até onde o clipe começa, do lado em que você está
    } else if (c.estado === 'indo') { c.estado = 'parado'; PERS.step(P, 0, 0, false, now); }
    else if (c.estado === 'dentro') { if (Math.abs(c.v) > 1.2 || c.dir % 2) { aviso('Pare o carro para descer'); return true; }
      if (!c.pass && (c.am.est === 'indo' || c.am.est === 'entrando' || c.am.est === 'saindo')) return true;
      if (!c.pass && c.am.est === 'dentro') { c.v = 0; c.am.est = 'saindo'; c.am.t0 = now; c.am.comJog = true; return true; }
      c.v = 0; c.re = false; c.estado = 'saindo'; c.t0 = now; }
    return true;
  }
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyF' && c.amigoOn && c.on && c.estado === 'dentro' && !c.pass) { if (Math.abs(c.v) > 1.2 || c.dir % 2) aviso('Pare o carro primeiro'); else chamaAmigo(performance.now()); } });
  // a pé: não atravessa o carro estacionado
  function bate(x, y) { if (!c.on || c.estado === 'dentro') return false; const [mx, mz] = emMetros(x - c.x, y - c.y); return Math.abs(mx) < 1.0 && Math.abs(mz) < 2.35; }
  function poeEm(x, y, dir) { c.x = x; c.y = y; c.dir = ((dir | 0) % 16 + 16) % 16; c.v = 0; c.re = false; c.on = true; c.estado = 'parado'; api.escondido = false; }
  function reinicia() { c.on = false; c.estado = 'parado'; c.v = 0; c.re = false; c.disp = false; c.pass = false; api.escondido = false; c.am.est = 'fora'; c.am.existe = false; }
`;
s = s.slice(0, i0) + novo + s.slice(i1);
rep("const api = { itens, escondido: false, estado: () => c.estado, car: c };", "const api = { itens, escondido: false, estado: () => c.estado, car: c, interage, ocupado, rotulo, bate, poeEm, reinicia, set disponivel(v) { c.disp = !!v; }, get disponivel() { return c.disp; }, set amigoOn(v) { c.amigoOn = !!v; } };");
rep("dir: 0, re: false,", "dir: 0, disp: false, amigoOn: false, re: false,");
rep("// TESTE do carro (só em mundo_sprites.html): C = coloca/tira o carro à frente do personagem; V = gira o carro (8 direções);", "// CARRO do jogo (CARROT). As cenas colocam o carro com CARROT.poeEm(x, y, dir) e liberam com CARROT.disponivel = true.");
fs.writeFileSync('carro.js', s); console.log('ok');
