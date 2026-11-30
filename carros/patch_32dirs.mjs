// gera_entrar.html: modo ?n32=1 -> 32 direções (11,25°); só para a folha 'dirigir32' (carro com motorista, usada no mapa grande). Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes('n32')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); h = h.replace(a, () => b); };
rep("const Q = new URLSearchParams(location.search),", "const N32 = new URLSearchParams(location.search).get('n32') === '1';\nif (N32) { const PRINC = { 0: 'S', 4: 'SE', 8: 'E', 12: 'NE', 16: 'N', 20: 'NW', 24: 'W', 28: 'SW' }; DIRS.length = 0; for (let i = 0; i < 32; i++) DIRS.push(PRINC[i] || 'a' + i); for (let i = 0; i < 32; i++) ANGD[DIRS[i]] = i * 11.25; for (const k of Object.keys(ANGD)) if (!DIRS.includes(k)) delete ANGD[k]; }\nconst Q = new URLSearchParams(location.search),");
rep("res.anims[nome] = {", "res.anims[N32 ? nome + '32' : nome] = {");
fs.writeFileSync('carros/gera_entrar.html', h); console.log('ok');
