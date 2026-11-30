// Gera os arquivos do modelador da cabeça: animacao3d/modelador_cabeca_motor.js (boneco + Mixamo + gancho setCabeca) e modelador_cabeca_dados.js (o desenho original do dono como padrão)
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const bruto = ['animacao3d/boneco_orig.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/correr.js', 'animacao3d/mixamo/luta.js', 'animacao3d/mixamo/jab_cross.js', 'animacao3d/mixamo/dying.js'].map(L).join('\n');
const drv = `
function resetaOssos(){ for (const s of [-1,1]) for (const n of ['ombro','cotovelo','quad','joelho','tornozelo']) lados[s][n].quaternion.identity(); quadril.quaternion.identity(); tronco.quaternion.identity(); pescoco.quaternion.identity(); }
function pousa(){ quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new THREE.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
{ const d = 6, EL = Math.atan(.5); cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const CL = { andar: [MIXAMO_ANDAR, "loop"], correr: [MIXAMO_CORRER, "loop"], luta: [MIXAMO_LUTA, "loop"], jab: [MIXAMO_JAB_CROSS, "uma"], morrer: [MIXAMO_DYING, "uma"] };
const cabecaPartes = partes.filter(q => q.nome === 'Crânio' || q.nome === 'Orelha'), vv = new THREE.Vector3();
function pose(ang, p, t){ resetaOssos(); quadril.position.y = H0; if (p === 'parado') { quadril.position.y = H0 + .004 * Math.sin(t * 2); for (const s of [-1,1]) { lados[s].cotovelo.rotation.x = 0; lados[s].ombro.rotation.z = 0; lados[s].ombro.position.x = s * .232; } } else { const [c, m] = CL[p], n = c.frames.length; for (const s of [-1,1]) lados[s].ombro.position.x = s * .265; let f = t * c.fps; f = m === "loop" ? f % n : Math.min(n - 1, f); poseMixamo(c, f); ajustaBracos(); } pousa(); raiz.rotation.y = ang*Math.PI/180; raiz.updateMatrixWorld(true); }
const Q0 = (() => { resetaOssos(); raiz.rotation.y = 0; raiz.updateMatrixWorld(true); return cabeca.getWorldQuaternion(new THREE.Quaternion()).clone(); })(), qq = new THREE.Quaternion();
function giroCabeca(){ cabeca.getWorldQuaternion(qq); qq.multiply(Q0.clone().invert()); const e = new THREE.Matrix4().makeRotationFromQuaternion(qq).elements, M = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M.push(e[c * 4 + r]); return M; }
function ancora(){ cabeca.getWorldPosition(vv); vv.project(cam); return [(vv.x + 1) / 2 * FW, (1 - vv.y) / 2 * FH]; }
window.E = { FW, FH, dur(p){ if (p === "parado") return 1; return CL[p][0].frames.length / CL[p][0].fps; },
  // corpo sem a cabeça (a cabeça é colocada pelo modelador, pixel a pixel) + onde está a base da cabeça no quadro
  corpo(ang, p, t){ pose(ang, p, t); cabecaPartes.forEach(q => q.mesh.visible = false); const px = pixelArt(); cabecaPartes.forEach(q => q.mesh.visible = true); const [ax, ay] = ancora(); return { px, ax, ay, M: giroCabeca() }; },
  // só a cabeça 3D (para criar o ponto de partida das diagonais)
  cabecaSozinha(ang){ pose(ang, 'parado', 0); const vis = partes.map(q => q.mesh.visible); partes.forEach(q => q.mesh.visible = cabecaPartes.includes(q)); const px = pixelArt(); partes.forEach((q, i) => q.mesh.visible = vis[i]); const [ax, ay] = ancora(); return { px, ax, ay }; } };
`;
fs.writeFileSync('animacao3d/modelador_cabeca_motor.js', '// GERADO por faz_modelador_cabeca.mjs\n(function(){\nconst MODELO_BONECO = {};\n' + bruto + '\n' + drv + '\n})();\n');
// padrão = desenho do dono (pintura/rosto_grade.json): frente cols 0-17 (orelhas nas colunas 0 e 17, linhas 9-11), perfil cols 20-35 (orelha: 3x5 em cols 26-28, linhas 9-13). Grades 24x24, cabeça com 12 como coluna central, linhas +2.
const g = JSON.parse(fs.readFileSync('pintura/rosto_grade.json', 'utf8')), R = 24, C = 24, F = Array.from({ length: R }, () => Array(C).fill('.')), P = Array.from({ length: R }, () => Array(C).fill('.'));
g.forEach((s, r) => { for (let c = 0; c < 18; c++) if (s[c] !== '.') F[r + 2][c + 3] = ((c === 0 || c === 17) && r >= 9 && r <= 11) ? 'e' : 's'; for (let c = 20; c < 36; c++) if (s[c] !== '.') P[r + 2][c - 16] = 's'; });
for (let r = 9; r <= 13; r++) for (let c = 26; c <= 28; c++) P[r + 2][c - 16] = 'e';
fs.writeFileSync('animacao3d/modelador_cabeca_dados.js', '// GERADO por faz_modelador_cabeca.mjs: desenho da cabeça do dono (s = pele, e = orelha, . = vazio), 24x24, cabeça centrada na coluna 12\nconst CABECA_PADRAO = ' + JSON.stringify({ F: F.map(r => r.join('')), P: P.map(r => r.join('')) }) + ';\n');
console.log('ok');
