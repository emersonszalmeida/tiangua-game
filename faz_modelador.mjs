// Gera animacao3d/modelador.html: editor do boneco 3D (peças, tamanhos, cores) com visão lisa e prévia em pixel. Uso: node faz_modelador.mjs
// O dono edita, baixa o modelo_boneco.json e o coloca em animacao3d/; o jogo (faz_mundo3d.mjs) passa a usá-lo.
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const SRC = ['animacao3d/boneco.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/luta.js'].map(L).join('\n');
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Modelador do boneco</title>
<style>
body{margin:0;background:#1d1a17;color:#ddd;font:13px system-ui;display:flex;height:100vh}
#esq{width:370px;overflow:auto;padding:10px;box-sizing:border-box;background:#26221f}
#dir{flex:1;display:flex;flex-direction:column;align-items:center;padding:10px;overflow:auto}
#vistas{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
canvas{border:2px solid #000;background:#3a4a30;touch-action:none}#lisa{cursor:grab;background:radial-gradient(#4a5a42,#2f3a2a)}#px{image-rendering:pixelated}
button{background:#3a342e;color:#ddd;border:1px solid #000;border-radius:4px;padding:4px 8px;cursor:pointer;margin:2px}button:hover{background:#4a423a}button.on{background:#c98a2b;color:#000}
details{margin:6px 0;border:1px solid #3a342e;border-radius:5px;padding:4px 8px}summary{cursor:pointer;color:#e9c07a;font-weight:600}
.l{display:grid;grid-template-columns:96px 1fr 58px;gap:4px;align-items:center;margin:2px 0}.l input[type=number]{width:58px;background:#1d1a17;color:#ddd;border:1px solid #000}
.cor{display:flex;align-items:center;gap:4px;margin:3px 0}.cor input[type=color]{width:34px;height:24px;border:1px solid #000;padding:0;background:none}
#lista button{display:block;width:100%;text-align:left;margin:1px 0}.dica{color:#999;font-size:12px;line-height:1.4;margin:6px 0}
h4{margin:8px 0 2px;color:#e9c07a}
</style></head><body>
<div id="esq">
  <b>Modelador do boneco</b>
  <div class="dica">Clique numa peça no boneco liso (ou na lista) e ajuste. As mudanças ficam salvas neste navegador. Quando estiver bom, <b>Baixar .json</b> e me diga onde salvou, que eu ponho no jogo.</div>
  <div><button id="bDesf">↶ Desfazer</button><button id="bBaixa">Baixar .json</button><button id="bAbre">Abrir…</button><button id="bPadrao">Voltar ao padrão do jogo</button><input type="file" id="fAbre" accept=".json" style="display:none"></div>
  <details open><summary>Geral</summary><div id="geral"></div></details>
  <details open><summary>Peça selecionada: <span id="selNome" style="color:#fff">nenhuma</span></summary><div id="peca"><div class="dica">Clique numa peça.</div></div></details>
  <details><summary>Cores</summary><div id="cores"></div></details>
  <details><summary>Todas as peças</summary><div id="lista"></div></details>
</div>
<div id="dir">
  <div style="margin-bottom:6px">Pose: <button data-p="parado" class="on">Parado</button><button data-p="andar">Andando</button><button data-p="luta">Guarda</button> · <span id="infoV" class="dica"></span></div>
  <div id="vistas"><canvas id="lisa" width="520" height="520"></canvas><canvas id="px"></canvas></div>
  <div class="dica">Esquerda: manequim liso (arraste para girar/inclinar, clique numa peça para selecionar). Direita: como fica no jogo (pixel), olhando para o lado em que você girou a vista.</div>
</div>
<script src="three.min.js"></script>
<script>
const SRC = ${JSON.stringify(SRC)};
const PADRAO = { geral: { altura: 65, cabeca: 1.25, engrossa: 1.2, roupa: true, meshy: false, cabelo: false, barba: false, flat: false }, cores: {}, partes: {} };
const LS = 'modelo_boneco_v1', clone = o => JSON.parse(JSON.stringify(o));
let modelo = clone(PADRAO); try { const s = localStorage.getItem(LS); if (s) { const m = JSON.parse(s); modelo = { geral: { ...PADRAO.geral, ...(m.geral || {}) }, cores: m.cores || {}, partes: m.partes || {} }; } } catch (e) { }
function construir(m) { return new Function('THREE', 'MODELO_BONECO', SRC + '\\nreturn { partes, raiz, quadril, tronco, pescoco, lados, cam, cena, luz, rd, pixelArt, FW, FH, H0, T, PAL, CONTORNO, LINHA, poseMixamo, MIXAMO_ANDAR, MIXAMO_LUTA };')(THREE, m); }
function descarta(B) { try { B.rd.dispose(); B.rd.forceContextLoss(); } catch (e) { } }
// lista de todas as peças (com roupa, cabelo e barba ligados), uma vez
const NOMES = (() => { const B = construir({ geral: { roupa: true, cabelo: true, barba: true }, partes: {} }); const r = []; for (const p of B.partes) if (!r.includes(p.nome)) r.push(p.nome); descarta(B); return r; })();
let B = null, sel = null, yaw = 330, el = 22, pose = 'parado', t0 = performance.now(), sujo = true, hover = null;
const hist = []; const empilha = () => { hist.push(JSON.stringify(modelo)); if (hist.length > 200) hist.shift(); };
const salva = () => { try { localStorage.setItem(LS, JSON.stringify(modelo)); } catch (e) { } };
function desfaz() { const s = hist.pop(); if (!s) return; modelo = JSON.parse(s); salva(); sujo = true; montaPainel(); }
// ---- vistas ----
const T = THREE;
const lisa = document.getElementById('lisa'), r2 = new T.WebGLRenderer({ canvas: lisa, antialias: true, alpha: true }); r2.setSize(520, 520, false); r2.setClearColor(0, 0);
const c2 = new T.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, .1, 20), amb = new T.AmbientLight(0xffffff, .55), px = document.getElementById('px'), pcx = px.getContext('2d'); pcx.imageSmoothingEnabled = false;
let suave = null, destaque = null, guia = null;
function T_() { return B.T; }
function preparaCena() {
  const T = B.T; B.cena.add(amb); guia = new T.Group(); const ch = new T.Mesh(new T.CircleGeometry(.55, 40), new T.MeshBasicMaterial({ color: 0x24301f })); ch.rotation.x = -Math.PI / 2; ch.position.y = .002; guia.add(ch);
  const ar = new T.Mesh(new T.ConeGeometry(.06, .18, 16), new T.MeshBasicMaterial({ color: 0x6fd16f })); ar.rotation.x = Math.PI / 2; ar.position.set(0, .01, .62); guia.add(ar); B.cena.add(guia);
  suave = new Map(); destaque = new Map(); const CORES = { pele: 0xd6b8a6, camisa: 0x7d4a96, calca: 0x2f3850, sapato: 0x5a4230, cabelo: 0x4a3a2e, cueca: 0x77736e };
  for (const p of B.partes) { const cor = B.PAL[p.cls] ? parseInt(B.PAL[p.cls][2].slice(1), 16) : 0xcccccc; const m = new T.MeshLambertMaterial({ color: cor }); suave.set(p, m); const h = m.clone(); h.emissive = new T.Color(0x7a5410); destaque.set(p, h); }
}
function reconstroi() { if (B) descarta(B); B = construir(modelo); px.width = B.FW * 5; px.height = B.FH * 5; pcx.imageSmoothingEnabled = false; preparaCena(); sujo = false; }
const ANG = [0, 45, 90, 135, 180, -135, -90, -45], NOM = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
function poseParado() { for (const o of osso()) o.quaternion.identity(); B.quadril.position.y = B.H0; for (const s of [-1, 1]) { const L = B.lados[s]; L.cotovelo.rotation.x = -.35; L.ombro.rotation.z = s * .16; L.quad.rotation.z = s * .06; } }
const osso = () => [B.quadril, B.tronco, B.pescoco, ...[-1, 1].flatMap(s => ['ombro', 'cotovelo', 'quad', 'joelho', 'tornozelo'].map(n => B.lados[s][n]))];
function aplicaPose(t) {
  const T = B.T; for (const o of osso()) o.quaternion.identity();
  if (pose === 'parado') poseParado(); else if (pose === 'andar') B.poseMixamo(B.MIXAMO_ANDAR, (t * 30 * 1.2) % B.MIXAMO_ANDAR.frames.length); else B.poseMixamo(B.MIXAMO_LUTA, (t * 30) % B.MIXAMO_LUTA.frames.length);
  if (pose === 'parado') { B.raiz.updateMatrixWorld(true); B.quadril.position.y = B.H0 - new T.Box3().setFromObject(B.raiz).min.y; }
}
function quadro(agora) {
  if (sujo) reconstroi(); const t = (agora - t0) / 1000;
  // direção do personagem no jogo = oposto da vista, arredondado para 8 direções
  const idx = ((Math.round(-yaw / 45) % 8) + 8) % 8, dirIdx = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i).find(i => { const a = ((ANG[i] % 360) + 360) % 360, b = (((-yaw) % 360) + 360) % 360; return Math.abs(((a - b + 540) % 360) - 180) <= 22.5 + 1e-6; }) ?? 0;
  B.raiz.rotation.y = 0; aplicaPose(t);
  // vista lisa: câmera orbital
  const Tt = B.T; for (const p of B.partes) p.mesh.material = ((sel && p.nome === sel) || (hover && p.nome === hover) ? destaque : suave).get(p);
  amb.visible = guia.visible = true; B.luz.visible = true; const e = el * Math.PI / 180, y = yaw * Math.PI / 180; c2.position.set(Math.sin(y) * Math.cos(e) * 6, .9 + Math.sin(e) * 6, Math.cos(y) * Math.cos(e) * 6); c2.lookAt(0, .9, 0); r2.render(B.cena, c2);
  // vista em pixel: câmera isométrica fixa, personagem virado para a direção correspondente
  amb.visible = guia.visible = false; const EL = Math.atan(.5), d = 6; B.cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); B.cam.lookAt(0, .88, 0); B.cam.updateMatrixWorld(true);
  B.raiz.rotation.y = ANG[dirIdx] * Math.PI / 180; B.raiz.updateMatrixWorld(true); if (pose === 'parado') B.quadril.position.y = B.H0 - new B.T.Box3().setFromObject(B.raiz).min.y;
  const imd = new ImageData(B.pixelArt(), B.FW, B.FH); const tmp = quadro.tmp || (quadro.tmp = document.createElement('canvas')); tmp.width = B.FW; tmp.height = B.FH; tmp.getContext('2d').putImageData(imd, 0, 0);
  pcx.fillStyle = '#3a4a30'; pcx.fillRect(0, 0, px.width, px.height); pcx.drawImage(tmp, 0, 0, px.width, px.height);
  document.getElementById('infoV').textContent = 'vista em pixel: virado para ' + NOM[dirIdx];
  requestAnimationFrame(quadro);
}
// ---- seleção / órbita ----
const ray = new THREE.Raycaster(); function acha(e) { const r = lisa.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), c2); const h = ray.intersectObjects(B.partes.map(p => p.mesh), false)[0]; if (!h) return null; return B.partes.find(p => p.mesh === h.object).nome; }
let arr = null, mov = false; lisa.onpointerdown = e => { arr = [e.clientX, e.clientY]; mov = false; lisa.setPointerCapture(e.pointerId); lisa.style.cursor = 'grabbing'; };
lisa.onpointermove = e => { if (arr) { const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; if (Math.abs(dx) + Math.abs(dy) > 2) mov = true; yaw -= dx * .6; el = Math.max(-10, Math.min(80, el + dy * .4)); arr = [e.clientX, e.clientY]; } else hover = acha(e); };
lisa.onpointerup = e => { lisa.style.cursor = 'grab'; if (!mov) { const n = acha(e); sel = n; montaPeca(); } arr = null; };
// ---- painel ----
const $ = id => document.getElementById(id);
function slider(pai, rot, v, mn, mx, st, aoMudar) { const l = document.createElement('div'); l.className = 'l'; l.innerHTML = '<span>' + rot + '</span><input type="range" min="' + mn + '" max="' + mx + '" step="' + st + '" value="' + v + '"><input type="number" step="' + st + '" value="' + (+v).toFixed(3) + '">'; const [r, n] = l.querySelectorAll('input'); r.onpointerdown = r.onkeydown = empilha; r.oninput = () => { n.value = (+r.value).toFixed(3); aoMudar(+r.value); }; n.onchange = () => { empilha(); r.value = n.value; aoMudar(+n.value); }; pai.appendChild(l); }
function marca(pai, rot, v, aoMudar) { const l = document.createElement('label'); l.style.display = 'block'; l.innerHTML = '<input type="checkbox"' + (v ? ' checked' : '') + '> ' + rot; l.querySelector('input').onchange = e => { empilha(); aoMudar(e.target.checked); }; pai.appendChild(l); }
const muda = () => { salva(); sujo = true; };
function montaGeral() {
  const d = $('geral'); d.innerHTML = ''; const g = modelo.geral;
  slider(d, 'Altura (px)', g.altura, 40, 90, 1, v => { g.altura = Math.round(v); muda(); });
  slider(d, 'Cabeça (tam.)', g.cabeca, 1, 1.8, .01, v => { g.cabeca = v; muda(); });
  slider(d, 'Engrossar', g.engrossa, .8, 1.6, .01, v => { g.engrossa = v; muda(); });
  marca(d, 'Roupa (camiseta, calça, sapato)', g.roupa, v => { g.roupa = v; muda(); montaPainel(); }); marca(d, 'Cabelo', g.cabelo, v => { g.cabelo = v; muda(); montaPainel(); }); marca(d, 'Barba', g.barba, v => { g.barba = v; muda(); montaPainel(); });
  marca(d, 'Um tom só por peça (sem sombra)', g.flat, v => { g.flat = v; muda(); }); marca(d, 'Cinza liso do Meshy (pele e cueca)', g.meshy, v => { g.meshy = v; muda(); });
  const t = document.createElement('div'); t.className = 'dica'; t.textContent = 'Altura: 65 px ≈ 1,80 m no jogo (porta de 2,10 m = 73 px).'; d.appendChild(t);
}
function montaPeca() {
  const d = $('peca'); d.innerHTML = ''; $('selNome').textContent = sel || 'nenhuma'; if (!sel) { d.innerHTML = '<div class="dica">Clique numa peça.</div>'; return; }
  const o = modelo.partes[sel] || (modelo.partes[sel] = {}); const par = (k, rot, mn, mx, st, pad) => slider(d, rot, o[k] ?? pad, mn, mx, st, v => { o[k] = v; muda(); });
  const h = document.createElement('div'); h.className = 'dica'; h.textContent = 'Vale para os dois lados (espelhado). Posição em metros nos eixos da peça: lado, comprimento, frente.'; d.appendChild(h);
  par('dx', 'Para o lado', -.12, .12, .002, 0); par('dy', 'Comprimento', -.12, .12, .002, 0); par('dz', 'Frente / trás', -.12, .12, .002, 0);
  par('sx', 'Largura ×', .3, 2.5, .01, 1); par('sy', 'Altura ×', .3, 2.5, .01, 1); par('sz', 'Profundidade ×', .3, 2.5, .01, 1);
  marca(d, 'Mostrar a peça', !o.oculto, v => { o.oculto = !v; muda(); });
  const z = document.createElement('button'); z.textContent = 'Zerar esta peça'; z.onclick = () => { empilha(); delete modelo.partes[sel]; muda(); montaPeca(); }; d.appendChild(z);
}
function montaCores() {
  const d = $('cores'); d.innerHTML = ''; const classes = [['pele', 'Pele'], ['camisa', 'Camiseta'], ['calca', 'Calça'], ['sapato', 'Sapato'], ['cabelo', 'Cabelo e barba'], ['cueca', 'Cueca']];
  const tom = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  for (const [k, nome] of classes) {
    const base = B.PAL[k]; if (!base) continue; const c = modelo.cores[k] || {}; const tons = c.tons || base.slice(), cont = c.contorno || B.CONTORNO[k], lin = c.linha || B.LINHA[k];
    const h = document.createElement('h4'); h.textContent = nome; d.appendChild(h);
    const linha = (rot, valores, aoMudar) => { const l = document.createElement('div'); l.className = 'cor'; l.innerHTML = '<span style="width:70px">' + rot + '</span>'; valores.forEach((v, i) => { const inp = document.createElement('input'); inp.type = 'color'; inp.value = v; inp.onpointerdown = empilha; inp.onchange = inp.oninput = () => aoMudar(i, inp.value); l.appendChild(inp); }); d.appendChild(l); };
    linha('Cor base', [tons[2]], (i, v) => { const x = modelo.cores[k] || (modelo.cores[k] = {}); x.tons = [tom(v, .62), tom(v, .8), v, tom(v, 1.18)]; muda(); montaCores(); });
    linha('4 tons', tons, (i, v) => { const x = modelo.cores[k] || (modelo.cores[k] = {}); x.tons = tons.slice(); x.tons[i] = v; muda(); });
    linha('Contorno / linha', [cont, lin], (i, v) => { const x = modelo.cores[k] || (modelo.cores[k] = {}); if (i === 0) x.contorno = v; else x.linha = v; muda(); });
    const z = document.createElement('button'); z.textContent = 'Voltar à cor original'; z.onclick = () => { empilha(); delete modelo.cores[k]; muda(); montaCores(); }; d.appendChild(z);
  }
}
function montaLista() { const d = $('lista'); d.innerHTML = ''; for (const n of NOMES) { const b = document.createElement('button'); b.textContent = n + (modelo.partes[n] && Object.keys(modelo.partes[n]).length ? ' •' : ''); b.onclick = () => { sel = n; montaPeca(); }; d.appendChild(b); } }
function montaPainel() { montaGeral(); montaPeca(); if (B) montaCores(); montaLista(); }
// ---- botões ----
$('bDesf').onclick = desfaz; addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfaz(); } });
$('bBaixa').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(modelo, null, 1)], { type: 'application/json' })); a.download = 'modelo_boneco.json'; a.click(); };
$('bAbre').onclick = () => $('fAbre').click(); $('fAbre').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { empilha(); const m = JSON.parse(t); modelo = { geral: { ...PADRAO.geral, ...(m.geral || {}) }, cores: m.cores || {}, partes: m.partes || {} }; muda(); montaPainel(); }); };
$('bPadrao').onclick = () => { if (!confirm('Voltar ao padrão do jogo? Suas edições serão perdidas (dá para desfazer).')) return; empilha(); modelo = clone(PADRAO); muda(); montaPainel(); };
document.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { pose = b.dataset.p; document.querySelectorAll('button[data-p]').forEach(x => x.className = x === b ? 'on' : ''); });
reconstroi(); montaPainel(); requestAnimationFrame(quadro);
</script></body></html>`;
fs.writeFileSync('animacao3d/modelador.html', html); console.log('animacao3d/modelador.html (' + html.length + ' bytes)');
