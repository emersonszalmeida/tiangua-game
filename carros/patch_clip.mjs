// gera_entrar.html: personagem sentado não aparece fora da silhueta do carro (o pé aparecia embaixo da lataria). Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes('r.clip')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); h = h.replace(a, () => b); };
rep("return { px, corpo, dep, dp: r.dp, pronto: true }; }", "return { px, corpo, dep, dp: r.dp, pronto: true, clip: r.clip }; }");
rep("return { px, corpo, dep: r.dep, dp: r.dp, pronto: true }; }", "return { px, corpo, dep: r.dep, dp: r.dp, pronto: true, clip: r.clip }; }");
rep("const i = k * 4, pa = r.px[i + 3] > 0, ca = c.px[i + 3] > 0;", "const i = k * 4, ca = c.px[i + 3] > 0, pa = r.px[i + 3] > 0 && !(r.clip && !ca);   // clip: sentado = só aparece onde há carro");
rep("const mot = prep(quadroOk(ANGD[d], 'entrar', TEMPOS.entrar[TEMPOS.entrar.length - 1]));", "const mot = prep({ ...quadroOk(ANGD[d], 'entrar', TEMPOS.entrar[TEMPOS.entrar.length - 1]), clip: true });");
rep("r = espelha(prep(quadroOk((360 - ANGD[d]) % 360, fonte, tt))); } else r = quadroOk(ANGD[d], fonte, tt);", "r = espelha(prep({ ...quadroOk((360 - ANGD[d]) % 360, fonte, tt), clip: sentado(qi) })); } else r = { ...quadroOk(ANGD[d], fonte, tt), clip: sentado(qi) };");
rep("const dois = /P$/.test(nome),", "const sentado = qi => dirigir || (base === 'entrar' && qi >= t.length - 5) || (base === 'sair' && qi <= 3), dois = /P$/.test(nome),");
fs.writeFileSync('carros/gera_entrar.html', h); console.log('ok');
