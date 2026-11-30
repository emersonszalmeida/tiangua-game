// carro_teste.js: passageiro. E do lado direito do carro (lado oposto ao do motorista) = entra pela porta do passageiro, usando as folhas de entrar/sair ESPELHADAS (linha da direção oposta, desenhada invertida). Sentado como passageiro o carro não anda. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('c.pass')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("const [ox, oy] = emCasas(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); hx = c.x + ox;", "const sg = c.pass ? -1 : 1, [ox, oy] = emCasas(sg * (a[0] + (b[0] - a[0]) * u), a[1] + (b[1] - a[1]) * u); hx = c.x + ox;");
rep("dx = a[0] - b[0], dz = a[1] - b[1], ang = ANG[c.dir]", "dx = (a[0] - b[0]) * (c.pass ? -1 : 1), dz = a[1] - b[1], ang = ANG[c.dir]");
rep("c.rota = rotaAteAPorta(emMetros(hx - c.x, hy - c.y), META.entrar.raiz[0]);", "const de = emMetros(hx - c.x, hy - c.y); c.pass = de[0] < -.3; c.rota = rotaAteAPorta(de, [(c.pass ? -1 : 1) * META.entrar.raiz[0][0], META.entrar.raiz[0][1]]);");
rep("if (c.estado === 'dentro') { const dt = Math.min(.05, (now - c.ultD) / 1000); c.ultD = now; dirige(dt); }", "if (c.estado === 'dentro') { if (c.pass) segue('entrar', 1e9); else { const dt = Math.min(.05, (now - c.ultD) / 1000); c.ultD = now; dirige(dt); } }");
rep("c.estado === 'dentro' ? 'dirigir' :", "c.estado === 'dentro' ? (c.pass ? 'entrar' : 'dirigir') :");
rep("c.estado === 'dentro' ? (c.dir === 0 ?", "c.estado === 'dentro' && c.pass ? META.entrar.frames - 1 : c.estado === 'dentro' ? (c.dir === 0 ?");
rep("d = c.estado === 'parado' ? c.dir : c.dir;", "esp = c.pass && (c.estado === 'entrando' || c.estado === 'saindo' || c.estado === 'dentro'), d = esp ? (16 - c.dir) % 16 : c.dir;   // passageiro: linha da direção oposta, desenhada invertida");
rep("ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, q * cw, Math.round(d * meta.dirs.length / 16) * ch, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); ctx.restore();",
  "ctx.save(); ctx.imageSmoothingEnabled = false; const lin = Math.round(d * meta.dirs.length / 16) * ch;\n      if (esp) { ctx.translate(sx, sy); ctx.scale(-1, 1); ctx.drawImage(im, q * cw, lin, cw, ch, -Math.round(meta.anchor[0]), -Math.round(meta.anchor[1]), cw, ch); }\n      else ctx.drawImage(im, q * cw, lin, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); ctx.restore();");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
