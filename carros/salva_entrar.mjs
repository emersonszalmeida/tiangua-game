// uso: node carros/salva_entrar.mjs <saida do cdpshot (txt)>  -> carros/sprites/<Carro>_entrar.png/.json/.js e _sair
import fs from 'node:fs';
const m = fs.readFileSync(process.argv[2], 'utf8').match(/^pre: (".*")$/m); if (!m) { console.log('sem resultado'); process.exit(1); }
const r = JSON.parse(JSON.parse(m[1])); fs.mkdirSync('carros/sprites', { recursive: true });
for (const [n, a] of Object.entries(r.anims)) {
  const nome = r.nome + '_' + n; fs.writeFileSync('carros/sprites/' + nome + '.png', Buffer.from(a.sheet.split(',')[1], 'base64')); delete a.sheet;
  const j = { nome, dirs: a.dirs, frames: a.frames, ms: a.ms, raiz: a.raiz, loop: false, cell: a.cell, anchor: a.anchor, arquivo: nome + '.png' };
  fs.writeFileSync('carros/sprites/' + nome + '.json', JSON.stringify(j, null, 1)); fs.writeFileSync('carros/sprites/' + nome + '.js', 'window.CARRO_SPR = ' + JSON.stringify(j) + ';');
  console.log(nome, a.frames + 'q', a.cell.join('x'), 'ancora', a.anchor.map(v => v.toFixed(1)).join(','));
}
