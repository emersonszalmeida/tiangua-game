// Converte uma animação do Mixamo (FBX) em dados de movimento: node fbx_para_clip.mjs <arquivo.fbx> <saida.json>. Precisa de three@0.150.1 instalado (npm i three@0.150.1) na pasta onde roda.
import fs from 'node:fs';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
globalThis.self = globalThis;
const buf = fs.readFileSync(process.argv[2]); const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const fbx = new FBXLoader().parse(ab, ''), clip = fbx.animations.find(a => a.tracks.length);
const J = { quadril: 'Hips', peito: 'Spine2', pescoco: 'Neck', cabeca: 'Head', ombroE: 'LeftArm', cotE: 'LeftForeArm', pulsoE: 'LeftHand', ombroD: 'RightArm', cotD: 'RightForeArm', pulsoD: 'RightHand', coxaE: 'LeftUpLeg', joeE: 'LeftLeg', tornE: 'LeftFoot', pontaE: 'LeftToeBase', coxaD: 'RightUpLeg', joeD: 'RightLeg', tornD: 'RightFoot', pontaD: 'RightToeBase' };
const Qn = { quadril: 'Hips', peito: 'Spine2', cabeca: 'Head', ombroE: 'LeftArm', cotE: 'LeftForeArm', ombroD: 'RightArm', cotD: 'RightForeArm', coxaE: 'LeftUpLeg', joeE: 'LeftLeg', coxaD: 'RightUpLeg', joeD: 'RightLeg', tornE: 'LeftFoot', tornD: 'RightFoot' };
const osso = {}; fbx.traverse(o => { if (o.isBone && o.name.startsWith('mixamorig')) osso[o.name.replace('mixamorig', '')] ||= o; });
const v = new THREE.Vector3(), q = new THREE.Quaternion(), r5 = a => +a.toFixed(5);
fbx.updateMatrixWorld(true);
const esc = (osso.Hips.getWorldPosition(v), v.y > 10 ? .01 : 1);
const pos = () => { const f = {}; for (const [k, n] of Object.entries(J)) { osso[n].getWorldPosition(v); f[k] = [+(v.x * esc).toFixed(4), +(v.y * esc).toFixed(4), +(v.z * esc).toFixed(4)]; } return f; };
const quats = () => { const f = {}; for (const [k, n] of Object.entries(Qn)) { osso[n].getWorldQuaternion(q); f[k] = [r5(q.x), r5(q.y), r5(q.z), r5(q.w)]; } return f; };
const bind = { pos: pos(), q: quats() };
const mixer = new THREE.AnimationMixer(fbx); mixer.clipAction(clip).play();
const fps = 30, n = Math.round(clip.duration * fps), frames = [], qs = [];
for (let i = 0; i < n; i++) { mixer.setTime(i / fps); fbx.updateMatrixWorld(true); frames.push(pos()); qs.push(quats()); }
fs.writeFileSync(process.argv[3], JSON.stringify({ fps, n, bind, frames, q: qs }));
console.log('bind ombroE->cotE', bind.pos.cotE.map((x, i) => +(x - bind.pos.ombroE[i]).toFixed(3)), 'coxaE->joeE', bind.pos.joeE.map((x, i) => +(x - bind.pos.coxaE[i]).toFixed(3)), 'ombroD->cotD', bind.pos.cotD.map((x, i) => +(x - bind.pos.ombroD[i]).toFixed(3)));
console.log('bind q quadril', bind.q.quadril, 'ombroE', bind.q.ombroE);