// Gera folhas de sprites de um carro (pacote Quaternius CC0) nas 8 direções, mesma câmera/escala do personagem.
// uso: node faz_carro.mjs NormalCar1   -> carros/dados_carro.js ; depois abrir carros/gera_carro.html (ver comando no fim) e salvar com node carros/salva_carro.mjs
import fs from 'node:fs';
const nome = process.argv[2] || 'NormalCar1', d = 'carros/Realistic Car Pack - Nov 2018/OBJ/';
const obj = fs.readFileSync(d + nome + '.obj', 'utf8'), mtl = fs.readFileSync(d + nome + '.mtl', 'utf8');
fs.writeFileSync('carros/dados_carro.js', '// GERADO por faz_carro.mjs (Quaternius Realistic Car Pack, CC0)\nconst CARRO = ' + JSON.stringify({ nome, obj, mtl }) + ';\n');
console.log('carros/dados_carro.js escrito para ' + nome);
