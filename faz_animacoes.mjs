// Gera animacao3d/animacoes_orig.html: o personagem de primitivas (boneco_orig.js) tocando todas as animações do Mixamo nas 8 direções.
import fs from 'node:fs';
const L = a => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n');
const bruto = ['animacao3d/boneco_orig.js', 'animacao3d/mixamo.js', 'animacao3d/mixamo/jab_cross.js', 'animacao3d/mixamo/dying.js', 'animacao3d/mixamo/luta.js', 'animacao3d/mixamo/andar.js', 'animacao3d/mixamo/correr.js'].map(L).join('\n');
const drv = `
function resetaOssos(){ for (const s of [-1,1]) for (const n of ['ombro','cotovelo','quad','joelho','tornozelo']) lados[s][n].quaternion.identity(); quadril.quaternion.identity(); tronco.quaternion.identity(); pescoco.quaternion.identity(); }
function pousa(){ quadril.position.y = H0; raiz.updateMatrixWorld(true); quadril.position.y = H0 - new THREE.Box3().setFromObject(raiz).min.y; raiz.updateMatrixWorld(true); }
{ const d = 6, EL = Math.atan(.5); cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
const o = new THREE.Vector3(0,0,0).project(cam);
const CL = { andar: [MIXAMO_ANDAR, 'loop'], correr: [MIXAMO_CORRER, 'loop'], luta: [MIXAMO_LUTA, 'loop'], jab: [MIXAMO_JAB_CROSS, 'uma'], morrer: [MIXAMO_DYING, 'uma'] };
window.E = { FW, FH, PIX: (o.x+1)/2*FW, PIY: (1-o.y)/2*FH, dur(p){ if (p === 'parado') return 1; const [c, m] = CL[p]; return c.frames.length / c.fps; },
  desenha(ang, p, t){ resetaOssos(); quadril.position.y = H0;
    if (p === 'parado') { quadril.position.y = H0 + .004 * Math.sin(t * 2); for (const s of [-1,1]) { lados[s].cotovelo.rotation.x = 0; lados[s].ombro.rotation.z = 0; } }
    else { const [c, m] = CL[p], n = c.frames.length; let f = t * c.fps; f = m === 'loop' ? f % n : Math.min(n - 1, f); poseMixamo(c, f); }
    for (const s of [-1,1]) lados[s].ombro.position.x = s * (p === "parado" ? .232 : .265); if (p !== "parado") ajustaBracos(); pousa(); raiz.rotation.y = ang*Math.PI/180; return pixelArt(); } };
`;
fs.writeFileSync('animacao3d/animacoes_orig.js', '// GERADO por faz_animacoes.mjs\n(function(){\nconst MODELO_BONECO = {};\n' + bruto + '\n' + drv + '\n})();\n');
fs.writeFileSync('animacao3d/animacoes_orig.html', `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Animações do personagem</title>
<style>body{margin:0;background:#1d1a17;color:#ddd;font:14px system-ui}#top{padding:10px 14px}button{background:#3a342d;color:#ddd;border:1px solid #5a5148;border-radius:5px;padding:6px 12px;margin:0 3px;cursor:pointer}button.on{background:#c98a2b;color:#111}
#grade{display:grid;grid-template-columns:repeat(4,auto);gap:10px;padding:8px 14px;justify-content:start}.c{background:#2a2622;border:1px solid #4a423a;border-radius:8px;padding:6px;text-align:center;color:#aaa;font-size:12px}canvas{image-rendering:pixelated;display:block;background:#8a7a70}</style></head><body>
<div id="top"><b>Animações do personagem (primitivas no seu molde)</b> &nbsp; <span id="ps"></span> &nbsp; <label><input type="checkbox" id="lento"> câmera lenta (0,3×)</label></div>
<div id="grade"></div>
<script src="three.min.js"></script><script src="animacoes_orig.js"></script>
<script>
const POSES = [['parado', 'Parado'], ['andar', 'Andando'], ['correr', 'Correndo'], ['luta', 'Guarda'], ['jab', 'Jab + cruzado'], ['morrer', 'Morrer']];
const DIRS = [['S', 0], ['SE', 45], ['E', 90], ['NE', 135], ['N', 180], ['NW', -135], ['W', -90], ['SW', -45]];
const Z = 3, FW = E.FW, FH = E.FH; let pose = 'andar', t0 = performance.now();
const ps = document.getElementById('ps'); POSES.forEach(([k, n]) => { const b = document.createElement('button'); b.textContent = n; if (k === pose) b.className = 'on'; b.onclick = () => { pose = k; t0 = performance.now(); [...ps.children].forEach(x => x.className = x === b ? 'on' : ''); }; ps.appendChild(b); });
const grade = document.getElementById('grade'), tmp = document.createElement('canvas'); tmp.width = FW; tmp.height = FH; const tx = tmp.getContext('2d');
const cvs = DIRS.map(([n]) => { const d = document.createElement('div'); d.className = 'c'; const c = document.createElement('canvas'); c.width = FW * Z; c.height = FH * Z; d.appendChild(c); d.append(n); grade.appendChild(d); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; });
function loop(agora) {
  let t = Math.max(0, (agora - t0) / 1000) * (document.getElementById('lento').checked ? .3 : 1);
  const dur = E.dur(pose), tt = (pose === 'jab' || pose === 'morrer') ? t % (dur + 1) : t;   // as de uma vez repetem com pausa de 1 s no fim
  DIRS.forEach(([n, a], i) => { const px = E.desenha(a, pose, tt); tx.putImageData(new ImageData(px, FW, FH), 0, 0); const x = cvs[i]; x.fillStyle = '#8a7a70'; x.fillRect(0, 0, FW * Z, FH * Z);
    const bx = E.PIX, by = E.PIY; x.fillStyle = 'rgba(20,20,24,.30)'; for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) x.fillRect(Math.round(bx - hw) * Z, Math.round(by + dy) * Z, (hw * 2 + 1) * Z, Z);
    x.drawImage(tmp, 0, 0, FW * Z, FH * Z); });
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script></body></html>`);
console.log('ok');
