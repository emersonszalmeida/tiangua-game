// uso: node pintura/cabecas_8.mjs <desenho.png>  (corpo+cabeca separada, 8 direcoes: S SE E NE / N NW W SW) -> animacao3d/cabecas_dados.js
import {execFileSync} from 'node:child_process';import fs from 'node:fs';
execFileSync('node',['pintura/_an4.mjs',process.argv[2]],{stdio:'ignore'});
const H=JSON.parse(fs.readFileSync('pintura/_h28.json')),N=['S','SE','E','NE','N','NW','W','SW'],C={};
H.forEach((h,i)=>{if(h.linhas.some(l=>l.includes('?')))console.log('AVISO ? em',N[i]);C[N[i]]=h});
fs.writeFileSync('animacao3d/cabecas_dados.js','// GERADO por pintura/cabecas_8.mjs\n// O contorno, S pele, H cabelo, E orelha, . vazio. Queixo = ultima linha, centro = meio da largura.\nconst CABECAS = '+JSON.stringify(C)+';\n');console.log(Object.entries(C).map(([k,v])=>k+' '+v.w+'x'+v.h).join(' '));
