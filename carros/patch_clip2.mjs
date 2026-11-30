// o clip pela silhueta tirava o tronco (a janela lateral é aberta); agora só corta o que está ABAIXO do carro (o pé). Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes('bot[')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); h = h.replace(a, () => b); };
rep("pa = r.px[i + 3] > 0 && !(r.clip && !ca);", "pa = r.px[i + 3] > 0 && !(r.clip && Math.floor(k / FW) > bot[k % FW]);");
rep("const out = new Uint8ClampedArray(FW * FH * 4), dep = new Float32Array(FW * FH).fill(1e9), jan", "const bot = new Int16Array(FW).fill(-1); for (let k = 0; k < FW * FH; k++) if (c.px[k * 4 + 3] > 0) bot[k % FW] = Math.max(bot[k % FW], Math.floor(k / FW));   // linha mais baixa do carro em cada coluna\n  const out = new Uint8ClampedArray(FW * FH * 4), dep = new Float32Array(FW * FH).fill(1e9), jan");
fs.writeFileSync('carros/gera_entrar.html', h); console.log('ok');
