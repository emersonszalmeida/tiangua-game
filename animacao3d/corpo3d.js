// Corpo realista do Mixamo (malha com pesos de pele) desenhado em pixel art pela mesma rotina do boneco: cada região do corpo recebe uma classe de cor da paleta.
// Precisa de THREE e CORPO_CH36 (corpo/ch36.js); os clipes (corpo/clipe_*.js) são passados em aplica().
function criaCorpo(opc = {}) {
  const T = THREE, D = CORPO_CH36, ALT = opc.altura ?? 65, ALVO_PX = opc.visivel ?? 63, ESCALA = (opc.altura_m ?? 1.80) / ((D.ymax - D.ymin) / 100);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const PAL = { pele: ['#c19276', '#d6a88f', '#ddb8a3', '#e9cdbc'], camisa: ['#4b2a5a', '#6a3a80', '#7d4a96', '#9660b0'], calca: ['#1c2230', '#2a3244', '#333c52', '#3e4962'], sapato: ['#2f2018', '#4a3524', '#5a4230', '#6c5240'], cabelo: ['#2e2218', '#4a3a2e', '#5a4838', '#6b5a48'] };
  const CONTORNO = { pele: '#6e4e39', camisa: '#2a1736', calca: '#12161f', sapato: '#1d130d', cabelo: '#1d140d' }, LINHA = { pele: '#9c7458', camisa: '#3a2048', calca: '#161b27', sapato: '#241810', cabelo: '#2a1d12' };
  for (const [k, c] of Object.entries(opc.cores || {})) { if (!PAL[k]) continue; if (c.tons) PAL[k] = c.tons.slice(); if (c.contorno) CONTORNO[k] = c.contorno; if (c.linha) LINHA[k] = c.linha; }
  if (opc.flat) for (const k in PAL) PAL[k] = PAL[k].map(() => PAL[k][2]);
  const dec = (b64, Tipo) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Tipo(u.buffer); };
  // ----- esqueleto -----
  const ossos = D.osso.map(o => { const b = new T.Bone(); b.name = o.n; b.position.fromArray(o.pos); b.quaternion.fromArray(o.q); b.scale.fromArray(o.s); return b; });
  const raiz = new T.Group(), sub = new T.Group(); raiz.add(sub); sub.scale.setScalar(.01 * ESCALA);   // cm -> m, na altura pedida
  D.osso.forEach((o, i) => { if (o.p >= 0) ossos[o.p].add(ossos[i]); else sub.add(ossos[i]); });
  sub.updateMatrixWorld(true);
  const nomeIdx = Object.fromEntries(D.osso.map((o, i) => [o.n, i])), mundo0 = ossos.map(b => new T.Vector3().setFromMatrixPosition(b.matrixWorld).multiplyScalar(1 / (.01 * ESCALA)));   // posição de cada osso no repouso, em cm do modelo
  const CAB = Array.isArray(opc.cabeca) ? opc.cabeca : [opc.cabeca ?? 1, opc.cabeca ?? 1, opc.cabeca ?? 1]; ossos[nomeIdx.Head].scale.set(CAB[0], CAB[1], CAB[2]);   // cabeça maior (só depois de medir o repouso)
  const ESC = opc.escalaOssos || {}, mundoRaiz = () => { sub.updateMatrixWorld(true); return ossos.map(b => new T.Vector3().setFromMatrixPosition(b.matrixWorld).multiplyScalar(1 / (.01 * ESCALA))); };
  for (const [nome, k] of Object.entries(ESC)) for (const lado of ['Left', 'Right']) { const i = nomeIdx[lado + nome]; if (i !== undefined) ossos[i].scale.multiplyScalar(k); }   // ex.: {UpLeg: .55, Arm: .88} encurta pernas e braços (a pele acompanha)
  { const OM = opc.ombros ?? 0; if (OM) for (const [lado, sg] of [['Left', 1], ['Right', -1]]) { const b = ossos[nomeIdx[lado + 'Arm']], q = new T.Quaternion(); b.parent.getWorldQuaternion(q); b.position.add(new T.Vector3(sg * OM, 0, 0).applyQuaternion(q.invert())); } }   // braços afastados do corpo (cm)
  const mundoS = mundoRaiz(), pes0 = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map(n => nomeIdx[n]), lift = Math.min(...pes0.map(i => mundoS[i].y)) - Math.min(...pes0.map(i => mundo0[i].y));   // quanto o pé subiu por causa das pernas mais curtas
  const escReg = g => /^(coxa|canela|pe)/.test(g) ? (ESC.UpLeg ?? 1) : /^(manga|braco|antebraco|mao)/.test(g) ? (ESC.Arm ?? 1) : /^(cabeca|cabelo)/.test(g) ? (CAB[0] + CAB[1] + CAB[2]) / 3 : 1;
  // ----- regiões -----
  const pos = dec(D.pos, Float32Array), si = dec(D.si, Uint8Array), sw = dec(D.sw, Uint8Array), reg0 = dec(D.reg, Uint8Array), idx = dec(D.idx, Uint32Array), N = D.n;
  const REGS = ['cabeca', 'tronco', 'pelve', 'mangaE', 'mangaD', 'bracoE', 'bracoD', 'antebracoE', 'antebracoD', 'maoE', 'maoD', 'coxaE', 'coxaD', 'canelaE', 'canelaD', 'peE', 'peD', 'cabelo'];
  const CLS = { cabeca: 'pele', tronco: 'camisa', pelve: 'calca', mangaE: 'camisa', mangaD: 'camisa', bracoE: 'pele', bracoD: 'pele', antebracoE: 'pele', antebracoD: 'pele', maoE: 'pele', maoD: 'pele', coxaE: 'calca', coxaD: 'calca', canelaE: 'calca', canelaD: 'calca', peE: 'sapato', peD: 'sapato', cabelo: 'cabelo' };
  const reg = new Uint8Array(N), MANGA = opc.manga ?? .5;
  for (let v = 0; v < N; v++) { let g = D.grupos[reg0[v] - 1];
    if (/^braco[ED]$/.test(g)) { const e = g.slice(-1), a = mundo0[nomeIdx[e === 'E' ? 'LeftArm' : 'RightArm']], c = mundo0[nomeIdx[e === 'E' ? 'LeftForeArm' : 'RightForeArm']], ab = c.clone().sub(a), p = new T.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]).sub(a), t = p.dot(ab) / ab.lengthSq(); if (t < MANGA) g = 'manga' + e; }
    if (g === 'cabelo' || g === 'cabeca') { const hd = mundo0[nomeIdx.Head], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; g = (!opc.semCabelo && y > hd.y + 7 && (y > hd.y + 15 || z < hd.z - 3)) ? 'cabelo' : 'cabeca'; }   // cabelo: alto da cabeça e nuca; o rosto (frente, +z) fica de pele
    reg[v] = REGS.indexOf(g) + 1; }
  // ----- malha -----
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(si), 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(Float32Array.from(sw, x => x / 255), 4)); geo.setIndex(new T.BufferAttribute(idx, 1));
  const cores = new Float32Array(N * 3); for (let v = 0; v < N; v++) cores[v * 3] = reg[v] / 255; geo.setAttribute('color', new T.BufferAttribute(cores, 3)); geo.computeVertexNormals();
  // engrossa: empurra cada ponto para fora pela normal (cm do modelo, no repouso) — o corpo do Mixamo é magro; opc.engrossa multiplica (padrão 1)
  { const E = opc.engrossa ?? 1, LT = opc.larguraTorso ?? 1, BAR = opc.barriga ?? 0, PZ = opc.profTorso ?? 1, BY0 = mundo0[nomeIdx.Hips].y, BY1 = mundo0[nomeIdx.Spine2].y, nm = geo.attributes.normal.array, EC = { cabeca: 2.2, cabelo: 2.4, maoE: .5, maoD: .5, peE: .8, peD: .8, tronco: 3.2, pelve: 3.2, mangaE: 2.8, mangaD: 2.8, bracoE: 2.4, bracoD: 2.4, antebracoE: 2, antebracoD: 2, coxaE: 3.4, coxaD: 3.4, canelaE: 2.6, canelaD: 2.6, ...(opc.ec || {}) };
    for (let v = 0; v < N; v++) { const rg = REGS[reg[v] - 1], k = (EC[rg] ?? 1.5) * E / escReg(rg); /* EC = espessura final em cm; divide pela escala do osso, que depois multiplica */
      let kk = k; if (BAR && (rg === 'tronco' || rg === 'pelve')) { const y = pos[v * 3 + 1], w = y <= BY0 ? 1 : y >= BY1 ? 0 : (BY1 - y) / (BY1 - BY0); kk += BAR * w * Math.max(0, nm[v * 3 + 2]); } /* barriga: cm a mais (ou a menos) na frente da parte de baixo do tronco */
      pos[v * 3] += nm[v * 3] * kk; pos[v * 3 + 1] += nm[v * 3 + 1] * kk * .3; pos[v * 3 + 2] += nm[v * 3 + 2] * kk; }
    if (LT !== 1 || PZ !== 1) for (let v = 0; v < N; v++) { const g = REGS[reg[v] - 1]; if (g === 'tronco' || g === 'pelve') pos[v * 3] *= (g === 'pelve' ? 1 + (LT - 1) * .5 : LT); if (g === 'tronco' || g === 'pelve') pos[v * 3 + 2] *= (g === 'pelve' ? 1 + (PZ - 1) * .5 : PZ); }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }
  const lumM = new T.MeshLambertMaterial({ color: 0xffffff }), idM = new T.MeshBasicMaterial({ vertexColors: true });
  const malha = new T.SkinnedMesh(geo, lumM); malha.frustumCulled = false;
  const sk = new T.Skeleton(ossos, Array.from({ length: ossos.length }, (_, i) => new T.Matrix4().fromArray(dec(D.inv, Float32Array), i * 16)));
  sub.add(malha); malha.bind(sk, new T.Matrix4().fromArray(D.bind));
  // ----- renderização em pixel -----
  let PPM = opc.ppm ?? 35.7, FW = Math.ceil(ALT * 1.3 / 8) * 8, FH = FW;
  const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
  const rd = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, preserveDrawingBuffer: true }); rd.setPixelRatio(1); rd.setSize(FW, FH, false); rd.setClearColor(0, 0);
  const cena = new T.Scene(); cena.add(raiz); const luz = new T.DirectionalLight(0xffffff, 1); luz.position.set(-1, 1.4, 1.2); cena.add(luz);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  function enquadra() { const h = FH / PPM; cam.left = -h / 2; cam.right = h / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix(); const EL = Math.atan(.5), d = 6; cam.position.set(0, .88 + Math.sin(EL) * d, Math.cos(EL) * d); cam.lookAt(0, .88, 0); cam.updateMatrixWorld(true); }
  function leitura() { const c = document.createElement('canvas'); c.width = FW; c.height = FH; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, FW, FH).data; }
  const TONS = opc.tons ?? 4;
  function pixelArt() {
    malha.material = lumM; luz.visible = true; rd.render(cena, cam); const L = leitura();
    malha.material = idM; luz.visible = false; rd.render(cena, cam); const I = leitura();
    const out = new Uint8ClampedArray(FW * FH * 4), id = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH) ? 0 : (I[(y * FW + x) * 4 + 3] ? Math.round(I[(y * FW + x) * 4]) : 0);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const a = id(x, y); if (!a) continue; const cl = CLS[REGS[a - 1]] || 'pele', i = (y * FW + x) * 4;
      const v = (L[i] + L[i + 1] + L[i + 2]) / 3 / 255, k = TONS === 2 ? (v < .55 ? 1 : 3) : TONS === 3 ? (v < .42 ? 1 : v < .7 ? 2 : 3) : (v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3);
      let col = hex(PAL[cl][k]); const nb = [id(x - 1, y), id(x + 1, y), id(x, y - 1), id(x, y + 1)];
      if (nb.some(n => n === 0)) col = hex(CONTORNO[cl]); else if (nb.some(n => n !== a && n > a)) col = hex(LINHA[cl]);
      out.set([col[0], col[1], col[2], 255], i);
    }
    return out;
  }
  // ----- poses -----
  const hipsBind = D.osso[0].pos.slice(), cache = new Map(), pesoOsso = nomeIdx;
  const dados = clip => { let c = cache.get(clip); if (!c) { c = { q: dec(clip.q, Float32Array), hips: dec(clip.hips, Float32Array) }; cache.set(clip, c); } return c; };
  const qa = new T.Quaternion(), qb = new T.Quaternion(), pes = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map(n => nomeIdx[n]);
  // repouso: altura do tornozelo/dedo acima do chão (o modelo está de pé no repouso)
  const restY = pes.map(i => mundoS[i].y - D.ymin);
  // altura do chão por clipe: UM valor para o ciclo todo (o menor ponto de pé de todos os quadros), para o corpo não tremer subindo e descendo a cada quadro
  const chaoCache = new Map();
  function chao(clip) { let r = chaoCache.get(clip); if (r !== undefined) return r; raiz.position.y = 0; raiz.updateMatrixWorld(true); const c = dados(clip), n = clip.n, B = clip.B, e = .01 * ESCALA, ratio = hipsBind[1] / clip.hips0[1]; let g = 1e9; const v = new T.Vector3();
    for (let i = 0; i < n; i++) { for (let b = 0; b < B; b++) ossos[b].quaternion.fromArray(c.q, (i * B + b) * 4); ossos[0].position.set(hipsBind[0], c.hips[i * 3 + 1] * ratio, hipsBind[2]); sub.updateMatrixWorld(true); pes.forEach((p, k) => { const y = v.setFromMatrixPosition(ossos[p].matrixWorld).y / e - D.ymin; g = Math.min(g, y - restY[k]); }); }
    r = -(g + lift) * e; chaoCache.set(clip, r); return r; }
  function aplica(clip, f) {
    const cy = chao(clip), c = dados(clip), n = clip.n, B = clip.B; f = ((f % n) + n) % n; const i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f);
    for (let b = 0; b < B; b++) { qa.fromArray(c.q, (i * B + b) * 4); qb.fromArray(c.q, (j * B + b) * 4); ossos[b].quaternion.copy(qa.slerp(qb, t)); }
    const ratio = hipsBind[1] / clip.hips0[1], hy = (c.hips[i * 3 + 1] + (c.hips[j * 3 + 1] - c.hips[i * 3 + 1]) * t) * ratio; ossos[0].position.set(hipsBind[0], hy, hipsBind[2]);
    sub.updateMatrixWorld(true); raiz.position.y = cy; raiz.updateMatrixWorld(true);
  }
  function repouso() { D.osso.forEach((o, i) => { ossos[i].position.fromArray(o.pos); ossos[i].quaternion.fromArray(o.q); }); raiz.position.y = -lift * .01 * ESCALA; sub.updateMatrixWorld(true); }
  // calibra PPM para o corpo ficar com ALVO_PX de altura visível (em pé, de frente)
  enquadra(); { repouso(); const px = pixelArt(); let t = 999, b = -1; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (px[(y * FW + x) * 4 + 3]) { t = Math.min(t, y); b = Math.max(b, y); } const h = b - t + 1; if (h > 20) { PPM *= ALVO_PX / h * 1.0; enquadra(); } }
  return { raiz, ossos, cena, cam, luz, malha, pixelArt, aplica, repouso, rd, FW, FH, PAL, CLS, REGS, enquadra, descarta() { try { rd.dispose(); rd.forceContextLoss(); } catch (e) { } } };
}
