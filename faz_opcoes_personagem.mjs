// Gera animacao3d/opcoes_personagem.html: variantes do boneco lado a lado (no tamanho do jogo) para o dono escolher. Uso: node faz_opcoes_personagem.mjs
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const boneco = L('animacao3d/boneco.js'), mix = L('animacao3d/mixamo.js'), andar = L('animacao3d/mixamo/andar.js');
const ALT = 65;
const G = (extra) => ({ altura: ALT, cabeca: 1.25, engrossa: 1.2, meshy: false, roupa: false, cabelo: false, barba: false, flat: false, ...extra });
const V = [
  { nome: 'A · Atual', modelo: { geral: G({ cabeca: 1.5, meshy: true }) } },
  { nome: 'B · Cabeça menor', modelo: { geral: G({ meshy: true }) } },
  { nome: 'C · Roupa lisa', modelo: { geral: G({ roupa: true, flat: true }) } },
  { nome: 'D · Roupa com sombra', modelo: { geral: G({ roupa: true }) } },
  { nome: 'E · Sombra + cabelo e barba', modelo: { geral: G({ roupa: true, cabelo: true, barba: true }) } },
];
const bloco = (v, i) => `V[${i}] = (function () {
const MODELO_BONECO = ${JSON.stringify(v.modelo)};
${boneco}
${mix}
${andar}

const EL = Math.atan(.5), d = 6; cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true);
const OSSOS = () => [quadril, tronco, pescoco, ...[-1, 1].flatMap(s => ['ombro', 'cotovelo', 'quad', 'joelho', 'tornozelo'].map(n => lados[s][n]))];
const poseParado = () => { for (const o of OSSOS()) o.quaternion.identity(); quadril.position.y = H0; for (const s of [-1, 1]) { const L = lados[s]; L.cotovelo.rotation.x = -.35; L.ombro.rotation.z = s * .16; L.quad.rotation.z = s * .06; } raiz.updateMatrixWorld(true); quadril.position.y = H0 - new T.Box3().setFromObject(raiz).min.y; };
const ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 };
return { FW, FH, quadro(pose, dir) { raiz.rotation.y = ANG[dir] * Math.PI / 180; if (pose === 'parado') poseParado(); else { poseMixamo(MIXAMO_ANDAR, pose); } return new ImageData(pixelArt(), FW, FH); } };
})();`;
const linhas = [['parado', 'S', 'Parado · frente'], ['parado', 'SW', 'Parado · ¾'], [4, 'SE', 'Andando · ¾'], [12, 'E', 'Andando · lado'], [20, 'N', 'Andando · costas']];
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Opções do personagem</title>
<style>body{margin:0;background:#1d1a17;color:#ddd;font:14px system-ui}#top{padding:10px 14px;line-height:1.5}canvas{display:block;image-rendering:pixelated}</style></head><body>
<div id="top"><b>Opções do personagem</b> — tamanho real do jogo (${ALT} = ~63 px visíveis, 1,80 m). Esquerda: tamanho do jogo, ampliado 3×. Diga a letra que você prefere (pode misturar: ex. "cabeça da B com a roupa da D").</div>
<canvas id="c"></canvas>
<script src="three.min.js"></script>
<script>
const V = [];
${V.map(bloco).join('\n')}
const Z = 3, W = V[0].FW * Z, H = V[0].FH * Z, c = document.getElementById('c'), cols = V.length, rows = ${linhas.length}, TOP = 24;
c.width = cols * W; c.height = rows * H + TOP; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#3a4a30'; x.fillRect(0, 0, c.width, c.height);
const tmp = document.createElement('canvas'); tmp.width = V[0].FW; tmp.height = V[0].FH; const tx = tmp.getContext('2d');
const nomes = ${JSON.stringify(V.map(v => v.nome))}, linhas = ${JSON.stringify(linhas)};
x.fillStyle = '#fff'; x.font = '15px system-ui'; nomes.forEach((n, i) => x.fillText(n, i * W + 8, 17));
V.forEach((v, i) => linhas.forEach(([pose, dir, nome], r) => { tx.putImageData(v.quadro(pose, dir), 0, 0); x.drawImage(tmp, i * W, TOP + r * H, W, H); if (i === 0) { x.fillStyle = '#ffffffaa'; x.font = '11px system-ui'; x.fillText(nome, 6, TOP + r * H + 12); } }));
document.title = 'pronto';
</script></body></html>`;
fs.writeFileSync('animacao3d/opcoes_personagem.html', html); console.log('animacao3d/opcoes_personagem.html (' + html.length + ' bytes)');
