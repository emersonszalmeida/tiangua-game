// uso: node pintura/sprites_salva.mjs <saida do cdpshot (txt)>  -> animacao3d/sprites/<anim>.png + manifesto sprites_manifest.js
import fs from 'node:fs';
const txt = fs.readFileSync(process.argv[2], 'utf8'), m = txt.match(/^pre: (".*")$/m); if (!m) { console.log('sem resultado'); process.exit(1); }
const res = JSON.parse(JSON.parse(m[1])); fs.mkdirSync('animacao3d/sprites', { recursive: true });
for (const [n, a] of Object.entries(res.anims)) { fs.writeFileSync('animacao3d/sprites/' + n + '.png', Buffer.from(a.sheet.split(',')[1], 'base64')); delete a.sheet; a.arquivo = 'sprites/' + n + '.png'; }
fs.writeFileSync('animacao3d/sprites_manifest.js', '// GERADO por pintura/sprites_salva.mjs. Cada folha: colunas = quadros, linhas = direções (na ordem de "dirs"); cada animação tem a própria célula (cell) e âncora (anchor = ponto do chão sob o personagem, dentro da célula).\nconst SPRITES = ' + JSON.stringify(res, null, 1) + ';\n');
console.log(Object.entries(res.anims).map(([k, a]) => k + ':' + a.frames + 'q ' + a.cell.join('x')).join(' | '));
