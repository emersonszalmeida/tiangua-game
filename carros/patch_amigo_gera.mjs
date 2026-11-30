// gera_entrar.html: folhas com DOIS personagens (motorista sentado + amigo entrando/saindo/sentado do lado do passageiro). O amigo = personagem desenhado com o carro virado ao contrário e espelhado na horizontal. Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes('juntaC')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); h = h.replace(a, () => b); };
// 1) junta -> juntaC (devolve também profundidade e janela, para empilhar mais um personagem) + prep/espelha
const i0 = h.indexOf("function junta(c, r) {"), i1 = h.indexOf("// só o trecho com movimento");
if (i0 < 0 || i1 < 0) throw new Error('junta não achada');
const nova = `function prep(r) { const corpo = Uint8ClampedArray.from(r.px), px = Uint8ClampedArray.from(r.px); cabeca(px, r.ax, r.ay, r.M, { ...r, px }); return { px, corpo, dep: r.dep, dp: r.dp, pronto: true }; }   // corpo + cabeça já desenhados
function espelha(r) { const px = new Uint8ClampedArray(FW * FH * 4), corpo = new Uint8ClampedArray(FW * FH * 4), dep = new Float32Array(FW * FH);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const a = y * FW + x, b = y * FW + (FW - 1 - x); px.set(r.px.subarray(a * 4, a * 4 + 4), b * 4); corpo.set(r.corpo.subarray(a * 4, a * 4 + 4), b * 4); dep[b] = r.dep[a]; }
  return { px, corpo, dep, dp: r.dp, pronto: true }; }   // espelho em torno da coluna da origem do carro (câmera simétrica: a profundidade não muda)
function juntaC(c, r0) {
  const r = r0.pronto ? r0 : prep(r0), corpo = r.corpo;
  const out = new Uint8ClampedArray(FW * FH * 4), dep = new Float32Array(FW * FH).fill(1e9), jan = new Uint8Array(FW * FH);
  for (let k = 0; k < FW * FH; k++) { const i = k * 4, pa = r.px[i + 3] > 0, ca = c.px[i + 3] > 0;
    if (!pa && !ca) continue;
    const cabecaPx = pa && (r.px[i] !== corpo[i] || r.px[i + 1] !== corpo[i + 1] || r.px[i + 2] !== corpo[i + 2] || r.px[i + 3] !== corpo[i + 3]), pd = cabecaPx ? r.dp : r.dep[k];
    if (pa && (!ca || c.dep[k] > pd - TOL_D)) { out.set(r.px.subarray(i, i + 4), i); dep[k] = pd; }      // personagem na frente do carro (ou sem carro ali)
    else if (pa && c.jan[k]) { for (let q = 0; q < 3; q++) out[i + q] = Math.round(r.px[i + q] * (1 - VIDRO) + c.px[i + q] * VIDRO); out[i + 3] = 255; dep[k] = c.dep[k]; jan[k] = 1; }   // atrás do vidro: aparece fraco
    else { out.set(c.px.subarray(i, i + 4), i); dep[k] = c.dep[k]; jan[k] = c.jan[k]; } }   // carro na frente
  return { px: out, dep, jan };
}
const junta = (c, r) => juntaC(c, r).px;
`;
h = h.slice(0, i0) + nova + h.slice(i1);
// 2) animações novas
rep("dirigir: {} };", "dirigir: {}, entrarP: {}, sairP: {}, dirigirP: {} };");
rep("const dirigir = nome === 'dirigir', fonte = dirigir ? 'entrar' : nome, t = dirigir ?", "const dois = /P$/.test(nome), base = dois ? nome.slice(0, -1) : nome, dirigir = base === 'dirigir', fonte = dirigir ? 'entrar' : base, t = dirigir ?");
rep(": TEMPOS[nome], n = t.length", ": TEMPOS[base], n = t.length");
rep("const tt = t[qi], r = E.quadro(ANGD[d], fonte, tt); linha.push(junta(carros[d][dirigir ? qi : 0], r)); feitos++;", "const tt = t[qi]; let cc = carros[d][dirigir ? qi : 0], r;\n      if (dois) { const mot = prep(E.quadro(ANGD[d], 'entrar', TEMPOS.entrar[TEMPOS.entrar.length - 1])); cc = juntaC(cc, mot); r = espelha(prep(E.quadro((360 - ANGD[d]) % 360, fonte, tt))); } else r = E.quadro(ANGD[d], fonte, tt);\n      linha.push(juntaC(cc, r).px); feitos++;");
fs.writeFileSync('carros/gera_entrar.html', h); console.log('ok');
