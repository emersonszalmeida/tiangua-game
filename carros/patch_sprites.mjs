// Aplica (uma vez) em faz_sprites.mjs a variante "carro". Rodar: node carros/patch_sprites.mjs
import fs from 'node:fs';
let s = fs.readFileSync('faz_sprites.mjs', 'utf8');
if (s.includes("process.argv[2] === 'carro'")) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("const bruto = [", "const CARRO = process.argv[2] === 'carro';   // variante para o carro: quadro maior (320x224), câmera com proporção do quadro, clipes de entrar/sair e deslocamento do personagem junto do carro\nlet bruto = [");
rep(".map(L).join('\\n');\nconst drv", ".map(L).join('\\n');\nif (CARRO) {\n  bruto = bruto + '\\n' + L('animacao3d/mixamo/entrar.js') + '\\n' + L('animacao3d/mixamo/sair.js');\n  const a1 = 'const FW = Math.ceil(ALTURA_PX * 1.3 / 8) * 8, FH = FW;', a2 = 'new T.OrthographicCamera(-viewH / 2, viewH / 2, viewH / 2, -viewH / 2, .1, 20)';\n  if (!bruto.includes(a1) || !bruto.includes(a2)) throw new Error('boneco_orig mudou');\n  bruto = bruto.replace(a1, 'const FW = 320, FH = 224;').replace(a2, 'new T.OrthographicCamera(-FW / PPM / 2, FW / PPM / 2, FH / PPM / 2, -FH / PPM / 2, .1, 20)');\n}\nlet drv");
rep("const CL = { andar:", "const CL = { entrar: typeof MIXAMO_ENTRAR !== 'undefined' ? [MIXAMO_ENTRAR, 'uma'] : undefined, sair: typeof MIXAMO_SAIR !== 'undefined' ? [MIXAMO_SAIR, 'uma'] : undefined, andar:");
rep("pousa(); raiz.rotation.y = ang*Math.PI/180; raiz.updateMatrixWorld(true); }", "pousa(); if (p === 'entrar' || p === 'sair') posCarro(ang, p, t); else raiz.rotation.y = ang*Math.PI/180; raiz.updateMatrixWorld(true); }");
rep("function pose(ang, p, t){", `// ENTRAR/SAIR do carro (Mixamo). Quadro do carro: frente = +z, lado do motorista (esquerda) = +x. Entrar: o clipe começa fora do carro, do lado do motorista, e termina sentado virado 95° (frente do carro = +x do clipe); Sair: começa sentado olhando +z do clipe e sai pelo lado +x.
const CFG = { ax: .58, az: .35, piso: .2, portaIni: .66, sairPorta: 1.0 };   // ax, az: onde fica o quadril sentado, em metros no quadro do carro; piso: altura do assento sobre o chão; a página pode mudar
const _hips = (c, f) => { const n = c.frames.length, i = Math.min(n - 1, Math.floor(f)), j = Math.min(n - 1, i + 1), t = f - Math.floor(f), a = c.frames[i].quadril, b = c.frames[j].quadril; return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t); };
function posCarro(ang, p, t) {
  const ent = p === 'entrar', [c] = CL[p], f = Math.min(c.frames.length - 1, t * c.fps), h = _hips(c, f), h0 = c.frames[0].quadril, hf = c.frames[c.frames.length - 1].quadril, dx = h[0] - h0[0], dz = h[2] - h0[2];
  const dc = ent ? [-dz, dx] : [dx, dz], fim = ent ? [-(hf[2] - h0[2]), hf[0] - h0[0]] : [0, 0];
  const cx = CFG.ax - fim[0] + dc[0], cz = CFG.az - fim[1] + dc[1], a = ang * Math.PI / 180;
  raiz.rotation.y = a + (ent ? -Math.PI / 2 : 0);
  raiz.position.x = cx * Math.cos(a) + cz * Math.sin(a); raiz.position.z = -cx * Math.sin(a) + cz * Math.cos(a);
  const u = ent ? Math.max(0, Math.min(1, (dz - CFG.portaIni) / ((hf[2] - h0[2]) - CFG.portaIni))) : Math.max(0, Math.min(1, 1 - dx / CFG.sairPorta));
  raiz.position.y = CFG.piso * u;
}
function pose(ang, p, t){`);
rep("window.E = { FW, FH,", "window.E = { CFG, FW, FH,");
rep("fs.writeFileSync('animacao3d/sprites_motor.js', ", "fs.writeFileSync(CARRO ? 'animacao3d/sprites_motor_carro.js' : 'animacao3d/sprites_motor.js', ");
fs.writeFileSync('faz_sprites.mjs', s);
console.log('faz_sprites.mjs atualizado');
