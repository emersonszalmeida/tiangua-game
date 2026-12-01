// Animações de entrar, sair e dirigir de cada carro do trânsito (para o motorista descer e para o jogador poder pegar o carro).
// Gera carros_jogo/<nome>.js, carregado pelo jogo só quando precisa. Rodar depois do faz_transito.mjs.  uso: node faz_roubo.mjs [nome...]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const folhas = new Function(fs.readFileSync('mundo_mapa_transito_folha.js', 'utf8') + ';return TRANSITO_FOLHAS')(), quais = process.argv.slice(2);
fs.mkdirSync('carros_jogo', { recursive: true });
const OITO = 'S,SE,E,NE,N,NW,W,SW', tmp = path.join(os.tmpdir(), 'roubo.png');
for (const f of folhas) { if (quais.length && !quais.includes(f.nome)) continue; const t0 = Date.now(), B64 = {}, META = {};
  for (const [anim, dirs] of [['entrar', OITO], ['sair', OITO], ['dirigir', '']]) {
    const url = new URL('carros/gera_entrar.html', import.meta.url).href + '?v=' + f.nome + '&anim=' + anim + (dirs ? '&dirs=' + dirs : '');
    const s = execFileSync('node', ['cdpshot.mjs', url, tmp, '4', '600', '400', '(async()=>{for(let i=0;i<500&&!window.PRONTO;i++)await new Promise(r=>setTimeout(r,500));return window.PRONTO?window.RESULT:"nao ficou pronto"})()'], { maxBuffer: 1 << 28, timeout: 300000 }).toString();
    const m = s.match(/^pre: (".*")\r?$/m), r = m && JSON.parse(m[1]); if (!r || r[0] !== '{') { console.log(f.nome, anim, 'falhou', s.slice(0, 800)); process.exit(1); }
    const a = JSON.parse(r).anims[anim], png = a.sheet; delete a.sheet; B64[anim] = png; META[anim] = a; }
  // parado = o carro sem ninguém (16 direções, 1 quadro)
  const nomes = ['S', 'SSE', 'SE', 'ESE', 'E', 'ENE', 'NE', 'NNE', 'N', 'NNW', 'NW', 'WNW', 'W', 'WSW', 'SW', 'SSW'];
  B64.parado = f.vazio; META.parado = { frames: 1, dirs: nomes, cell: f.cell, anchor: f.anchor, ms: 80 };
  fs.writeFileSync('carros_jogo/' + f.nome + '.js', '// GERADO por faz_roubo.mjs\n(window.PELES = window.PELES || {})[' + JSON.stringify(f.nome) + '] = ' + JSON.stringify({ B64, META }) + ';\n');
  console.log(f.nome, Math.round(fs.statSync('carros_jogo/' + f.nome + '.js').size / 1024) + ' KB', Math.round((Date.now() - t0) / 1000) + ' s');
}
