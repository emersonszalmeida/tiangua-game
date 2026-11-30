// Le uma imagem com os bonecos inteiros (zoom 4x) onde o dono colocou as cabecas, extrai a cabeca de cada vista e troca em animacao3d/cabecas_dados.js
// uso: node pintura/cabecas_da_vista.mjs <imagem.png>   (vistas S, SE, E, NE da esquerda p/ direita)
import fs from 'node:fs'; const o = JSON.parse(fs.readFileSync('pintura/_cells.json'));
const M = { '63,63,63': 'H', '221,184,163': 'S', '110,78,57': 'O', '193,146,118': 'E' };
const JAN = { 0: ['S', 3, 20, 12], 1: ['SE', 2, 17, 12], 2: ['E', 0, 15, 11], 3: ['NE', 2, 17, 12] }; // nome, col0, col1, linha0 (20 linhas)
const src = fs.readFileSync('animacao3d/cabecas_dados.js', 'utf8'); const C = JSON.parse(src.slice(src.indexOf('{', src.indexOf('const CABECAS')), src.lastIndexOf('}') + 1));
for (const k in JAN) { const [nome, c0, c1, r0] = JAN[k], linhas = []; for (let r = r0; r < r0 + 20; r++) linhas.push(o[k].rows[r].slice(c0, c1 + 1).map(c => (c && M[c]) || '.').join('')); C[nome] = { w: c1 - c0 + 1, h: 20, linhas }; console.log(nome, C[nome].w + 'x20'); console.log(linhas.join('\n')); }
fs.writeFileSync('animacao3d/cabecas_dados.js', '// GERADO por pintura/cabecas_importa.mjs + cabecas_da_vista.mjs\n// O contorno, S pele, H cabelo, E orelha, . vazio. Cada cabeça tem o próprio tamanho; o centro é o meio da largura e o queixo é a última linha.\nconst CABECAS = ' + JSON.stringify(C) + ';\n');
