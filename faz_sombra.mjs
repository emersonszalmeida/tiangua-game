// Gera mundo_mapa_sombra_dados.js: o corpo 3D do personagem em cada quadro de cada animação, para o jogo projetar a sombra no chão (mundo_mapa_sombra.js).
// De cada parte do boneco guarda uns poucos pontos da superfície (uma vez) e a posição/rotação dela em cada quadro, com o personagem virado para S (o jogo gira para as outras direções).
// Uso: node faz_sombra.mjs   (abre o navegador sem janela por alguns segundos)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
execFileSync('node', ['faz_sprites.mjs', 'deitar'], { stdio: 'inherit' });
let h = fs.readFileSync('animacao3d/sprites_gera.html', 'utf8');
const tr = (a, b) => { if (!h.includes(a)) { console.log('sprites_gera.html mudou, não achei: ' + a.slice(0, 80)); process.exit(1); } h = h.replace(a, () => b); };
tr('<script src="sprites_motor.js"></script>', '<script src="sprites_motor_deitar.js"></script>');
const i = h.indexOf('const frames = {}; let feitos = 0;'), f = h.indexOf('</script>', i); if (i < 0) { console.log('sprites_gera.html mudou'); process.exit(1); }
h = h.slice(0, i) + `
const DIRS26 = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) { const n = Math.hypot(a, b, c); DIRS26.push([a / n, b / n, c / n]); }
const guarda = n => Math.max(-32767, Math.min(32767, Math.round(n)));
const base64 = v => { const b = new Uint8Array(Int16Array.from(v).buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
// pontos extremos de cada parte em 26 direções (no espaço dela): bastam para o contorno da sombra
const partes = E.malhas(0, 'parado', 0).map(m => { const p = m.geometry.attributes.position, usados = new Map();
  for (const d of DIRS26) { let melhor = -1e9, q = 0; for (let k = 0; k < p.count; k++) { const v = p.getX(k) * d[0] + p.getY(k) * d[1] + p.getZ(k) * d[2]; if (v > melhor) { melhor = v; q = k; } } const c = [p.getX(q), p.getY(q), p.getZ(q)].map(n => guarda(n * 10000)); usados.set(c.join(), c); }
  return [...usados.values()]; });
const anims = {};
for (const nome of Object.keys(ANIMS)) { const tm = tempos(nome), v = [];
  for (const t of tm.t) for (const m of E.malhas(0, ANIMS[nome].fonte || nome, t)) { const e = m.matrixWorld.elements; for (const k of [0, 4, 8]) v.push(guarda(e[k] * 8192), guarda(e[k + 1] * 8192), guarda(e[k + 2] * 8192)); v.push(guarda(e[12] * 2000), guarda(e[13] * 2000), guarda(e[14] * 2000)); }
  anims[nome] = { n: tm.t.length, v: base64(v) }; }
window.RESULT = JSON.stringify({ ppm: 1 / E.mpp, partes, anims }); window.PRONTO = true;
` + h.slice(f);
fs.writeFileSync('animacao3d/_gera_sombra.html', h);
const saida = execFileSync('node', ['cdpshot.mjs', pathToFileURL('animacao3d/_gera_sombra.html').href, 'sp_sombra.png', '3', '300', '200', "new Promise(r => { const f = () => window.PRONTO ? r(window.RESULT) : setTimeout(f, 200); f(); })"], { maxBuffer: 1 << 28, timeout: 180000 }).toString();
fs.unlinkSync('animacao3d/_gera_sombra.html'); fs.rmSync('sp_sombra.png', { force: true });
const m = saida.match(/^pre: (".*")\r?$/m); if (!m) { console.log('sem resultado:\n' + saida.slice(0, 600)); process.exit(1); }
const D = JSON.parse(JSON.parse(m[1]));
fs.writeFileSync('mundo_mapa_sombra_dados.js', '// GERADO por faz_sombra.mjs: corpo 3D por quadro, para a sombra projetada. NÃO editar à mão.\nconst SOMBRA_DADOS = ' + JSON.stringify(D) + ';\n');
console.log('sombra: ' + D.partes.length + ' partes; ' + Object.entries(D.anims).map(([k, a]) => k + ' ' + a.n).join(', ') + '; ' + Math.round(fs.statSync('mundo_mapa_sombra_dados.js').size / 1024) + ' KB');
