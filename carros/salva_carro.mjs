// uso: node carros/salva_carro.mjs <saida do cdpshot (txt)>  -> carros/sprites/<nome>.png + carros/sprites/<nome>.json
import fs from 'node:fs';
const m = fs.readFileSync(process.argv[2], 'utf8').match(/^pre: (".*")$/m); if (!m) { console.log('sem resultado'); process.exit(1); }
const r = JSON.parse(JSON.parse(m[1])); fs.mkdirSync('carros/sprites', { recursive: true });
fs.writeFileSync('carros/sprites/' + r.nome + '.png', Buffer.from(r.sheet.split(',')[1], 'base64')); delete r.sheet; r.arquivo = r.nome + '.png';
fs.writeFileSync('carros/sprites/' + r.nome + '.json', JSON.stringify(r, null, 1)); fs.writeFileSync('carros/sprites/' + r.nome + '.js', 'window.CARRO_SPR = ' + JSON.stringify(r) + ';');
console.log(r.nome, r.frames + 'q', r.cell.join('x'), 'ancora', r.anchor.map(v => v.toFixed(1)).join(','));
