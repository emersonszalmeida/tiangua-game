// gera_entrar.html: nova folha "dirigir" = carro com o motorista sentado (pose final do entrar) e as rodas girando em 4 quadros, nas 8 direções. Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes("'dirigir'")) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); h = h.replace(a, () => b); };
rep("objs.forEach(o => {", "const rodas = [];\nobjs.forEach(o => {");
rep("for (const ts of lados) raizC.add(constroi(ts, centroDe(ts))); });", "for (const ts of lados) { const g = constroi(ts, centroDe(ts)); raizC.add(g); rodas.push(g); } });");
rep("function carro(ang) {\n  raizC.rotation.y", "function carro(ang, q = 0) {\n  for (const r of rodas) r.rotation.x = q * 18 * Math.PI / 180;   // 18° por quadro (igual a gera_carro.html)\n  raizC.rotation.y");
rep("for (const d of DIRS) carros[d] = carro(ANGD[d]);", "for (const d of DIRS) carros[d] = [0, 1, 2, 3].map(q => carro(ANGD[d], q));");
rep("sair: { n: NQ, a: .7, b: 4.7 } };", "sair: { n: NQ, a: .7, b: 4.7 }, dirigir: {} };");
rep("const t = TEMPOS[nome], n = t.length,", "const dirigir = nome === 'dirigir', fonte = dirigir ? 'entrar' : nome, t = dirigir ? [0, 1, 2, 3].map(() => TEMPOS.entrar[TEMPOS.entrar.length - 1]) : TEMPOS[nome], n = t.length,");
rep("E.raiz(nome, tt)", "E.raiz(fonte, tt)");
rep("ms.push(i < n - 1 ? Math.round((t[i + 1] - t[i]) * 1000) : 700)", "ms.push(dirigir ? 80 : i < n - 1 ? Math.round((t[i + 1] - t[i]) * 1000) : 700)");
rep("for (const tt of t) { const r = E.quadro(ANGD[d], nome, tt); linha.push(junta(carros[d], r));", "for (let qi = 0; qi < t.length; qi++) { const tt = t[qi], r = E.quadro(ANGD[d], fonte, tt); linha.push(junta(carros[d][dirigir ? qi : 0], r));");
fs.writeFileSync('carros/gera_entrar.html', h);
console.log('ok');
