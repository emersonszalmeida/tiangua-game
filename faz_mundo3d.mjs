// Gera mundo3d.html: o jogo (mundo.html) com o personagem do jogador desenhado pelo boneco 3D (animacao3d/). Uso: node faz_mundo3d.mjs
// Rode `node faz_mundo.mjs` antes se mexer no jogo.
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const partes = ['animacao3d/boneco.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/jab_cross.js', 'animacao3d/mixamo/dying.js', 'animacao3d/mixamo/luta.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/correr.js', 'animacao3d/glue_mundo.js'];
const ALTURA_JOGO = 65;   // altura do boneco no jogo: 65 = 63 px visíveis = 1,80 m. Base do dono: porta de 2,10 m = vão de 73 px no desenho (34,8 px por metro) → 1,80 m = 62,6 px
const bruto = partes.map(L).join('\n'); 
// visual escolhido pelo dono (2026-11-24): opção D — roupa com sombra (camiseta roxa, calça, sapato), cabeça menor, sem cabelo. Se existir animacao3d/modelo_boneco.json (baixado do modelador), ele vale por cima.
const PADRAO = { geral: { altura: ALTURA_JOGO, cabeca: 1.25, engrossa: 1.2, roupa: true, meshy: false, cabelo: false, barba: false, flat: false }, cores: {}, partes: {} };
let modelo = PADRAO; if (fs.existsSync('animacao3d/modelo_boneco.json')) { const m = JSON.parse(fs.readFileSync('animacao3d/modelo_boneco.json', 'utf8')); modelo = { geral: { ...PADRAO.geral, ...(m.geral || {}) }, cores: m.cores || {}, partes: m.partes || {} }; console.log('usando animacao3d/modelo_boneco.json'); }
const vis = 'const MODELO_BONECO = ' + JSON.stringify(modelo) + ';\n' + bruto;
fs.writeFileSync('animacao3d/bundle3d.js', '// GERADO por faz_mundo3d.mjs (não edite): boneco 3D + clipes do Mixamo + cola com o jogo, dentro de uma função para não colidir com os nomes do jogo.\n(function () {\n' + vis + '\n})();\n');
let h = L('mundo.html').replace('<title>Mundo</title>', '<title>Mundo (boneco 3D)</title>'); const fim = h.lastIndexOf('</body>'); if (fim < 0) throw new Error('sem </body>');
h = h.slice(0, fim) + '<script src="animacao3d/three.min.js"></script><script src="animacao3d/bundle3d.js"></script>\n' + h.slice(fim);
fs.writeFileSync('mundo3d.html', h); console.log('mundo3d.html gerado (' + h.length + ' bytes)');
