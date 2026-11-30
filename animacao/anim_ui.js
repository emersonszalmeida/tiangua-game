// Tela de animação por ossos do editor-pixel (usa ANIM de anim_nucleo.js, ANIM_PRESETS e RIG_PADRAO).
(() => {
  const q = id => document.getElementById(id), A = ANIM, CW = 18;
  // personagens: cada um tem seu esqueleto e suas animações guardadas à parte no navegador
  const RIGS = { manequim: { nome: 'Manequim (vista SW)', rig: RIG_PADRAO, ls: 'pixel_editor_anim', arq: 'manequim' }, base: { nome: 'Personagem base (vista S)', rig: RIG_BASE_S, ls: 'pixel_editor_anim_baseS', arq: 'personagem_base_S' } };
  let qual = 'manequim'; try { const k = localStorage.getItem('pixel_editor_anim_qual'); if (RIGS[k]) qual = k; } catch (e) { }
  let LS = RIGS[qual].ls;
  let rig = null, imgs = {}, anims = {}, vistos = [], nome = '', frame = 0, osso = 'tronco', modo = 'gira', tmp = null, copia = null, zoom = 8, timer = 0, drag = null, scrub = false, ultG = 0;
  const undoA = [], redoA = [], cvA = q('aCv'), cx = cvA.getContext('2d'), off = document.createElement('canvas'), onion = document.createElement('canvas');
  const anim = () => anims[nome], bone = id => rig.partes.find(p => p.id === id), clona = o => JSON.parse(JSON.stringify(o));
  const arred = (v, m) => Math.round(v * m) / m;

  // ---------- carregar o esqueleto (decodifica os PNG das peças) ----------
  function carregaRig(r) {
    return Promise.all(r.partes.filter(p => p.img).map(p => new Promise(ok => {
      const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); imgs[p.id] = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; if (p.sombra) { const b = atob(p.sombra.v), v = new Int8Array(b.length); for (let i = 0; i < b.length; i++) v[i] = b.charCodeAt(i) << 24 >> 24; imgs[p.id].v = v; } ok(); }; im.src = p.img;
    }))).then(() => { rig = r; off.width = onion.width = r.w; off.height = onion.height = r.h; if (!bone(osso)) osso = r.partes[0].id; });
  }
  // ---------- guardar / desfazer ----------
  const snapA = () => JSON.stringify({ anims, nome, w: rig.w, h: rig.h, luz: rig.luz, pecas: Object.fromEntries(rig.partes.map(p => [p.id, { pivo: p.pivo, x: p.x, y: p.y }])) });
  function guarda(forca) { const t = Date.now(); if (!forca && t - ultG < 500) { ultG = t; return; } ultG = t; undoA.push(snapA()); if (undoA.length > 60) undoA.shift(); redoA.length = 0; }
  function restauraA(s) { const o = JSON.parse(s); anims = o.anims; nome = o.nome; rig.partes.forEach(p => { const s = o.pecas[p.id]; if (s) { p.pivo = s.pivo; if (s.x !== undefined) { p.x = s.x; p.y = s.y; } } }); rig.luz = o.luz; rig.w = o.w; rig.h = o.h; off.width = onion.width = rig.w; off.height = onion.height = rig.h; tmp = null; salva(); fit(); ui(); }
  function tamanho(nw, nh) {   // muda o tamanho do quadro: o personagem continua centralizado e com os pés a 2 px da borda de baixo
    nw = Math.max(16, Math.min(256, nw | 0 || rig.w)); nh = Math.max(16, Math.min(256, nh | 0 || rig.h)); if (nw === rig.w && nh === rig.h) return;
    guarda(true); const dx = Math.round((nw - rig.w) / 2), dy = nh - rig.h;
    rig.partes.forEach(p => { if (p.x !== undefined) { p.x += dx; p.y += dy; } p.pivo = [p.pivo[0] + dx, p.pivo[1] + dy]; });
    rig.w = nw; rig.h = nh; off.width = onion.width = nw; off.height = onion.height = nh; salva(); fit(); ui();
  }
  function desfaz() { if (!undoA.length) return; redoA.push(snapA()); restauraA(undoA.pop()); }
  function refaz() { if (!redoA.length) return; undoA.push(snapA()); restauraA(redoA.pop()); }
  let tSalva = 0; function salva() { clearTimeout(tSalva); tSalva = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify({ rig, anims, nome, vistos })); } catch (e) { } }, 300); }
  const aviso = t => { const d = q('aDica'); d.textContent = t; clearTimeout(aviso.t); aviso.t = setTimeout(() => d.textContent = dicaModo(), 3500); };
  const dicaModo = () => ({ gira: 'Arraste no desenho para girar o osso selecionado (clique numa peça para escolhê-la).', move: 'Arraste para deslocar o osso selecionado.', pivo: 'Arraste o ponto para mudar onde o osso gira (vale para todas as animações).' })[modo];

  // ---------- pose / chaves ----------
  function pose(f = frame) { const p = A.poseEm(anim(), f, rig); if (tmp && tmp.frame === f) p[tmp.id] = Object.assign({}, tmp.pose); return p; }
  const temChave = (id, f) => !!(anim().chaves[id] && anim().chaves[id][f]);
  function poeChave(id, f, v) { const c = anim().chaves; (c[id] ||= {})[f] = { r: v.r, dx: v.dx, dy: v.dy, sx: v.sx, sy: v.sy }; if (tmp && tmp.id === id && tmp.frame === f) tmp = null; }
  function aplica(id, mud) { const v = Object.assign({}, pose()[id], mud); if (q('aAuto').checked) poeChave(id, frame, v); else tmp = { id, frame, pose: v }; salva(); }
  function apagaChave(id, f) { const c = anim().chaves[id]; if (c && c[f] !== undefined && A.quadrosDe(c).length > 1) { guarda(true); delete c[f]; salva(); ui(); } else if (c && c[f]) aviso('Cada osso precisa de pelo menos uma chave.'); }

  // ---------- desenho ----------
  function fit() { const v = q('aView'), r = v.getBoundingClientRect(); if (!rig || r.width < 50) return; zoom = Math.max(2, Math.min(Math.floor((r.width - 20) / rig.w), Math.floor((r.height - 20) / rig.h))); cvA.width = rig.w * zoom; cvA.height = rig.h * zoom; desenha(); }
  function pinta(c, buf, alfa) { const x = c.getContext('2d'); x.putImageData(new ImageData(buf, rig.w, rig.h), 0, 0); cx.globalAlpha = alfa; cx.drawImage(c, 0, 0, rig.w * zoom, rig.h * zoom); cx.globalAlpha = 1; }
  const optR = () => ({ luzFixa: q('aLuzFixa').checked });
  function desenha() {
    if (!rig || !anim()) return; const W = rig.w, H = rig.h, Z = zoom;
    cx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { cx.fillStyle = ((x + y) / 2) % 2 ? '#3c3834' : '#46413c'; cx.fillRect(x * Z, y * Z, 2 * Z, 2 * Z); }
    cx.fillStyle = '#ffffff22'; cx.fillRect(0, (H - 2) * Z, W * Z, 1);   // chão (os pés ficam a 2 px da borda)
    cx.fillStyle = '#ffffff10'; cx.fillRect((W / 2) * Z, 0, 1, H * Z);
    if (q('aCeb').checked && frame > 0) { const x = onion.getContext('2d'); x.clearRect(0, 0, W, H); pinta(onion, A.renderiza(rig, imgs, pose(frame - 1), optR()), .3); }
    const P = pose(); pinta(off, A.renderiza(rig, imgs, P, optR()), 1);
    if (q('aVeOssos').checked) {
      const S = A.resolve(rig, P), pt = p => [S[p.id].pivo[0] * Z, S[p.id].pivo[1] * Z];
      cx.lineWidth = 1.5; cx.strokeStyle = '#7ac0ff'; rig.partes.forEach(p => { if (!p.pai) return; const a = pt(bone(p.pai)), b = pt(p); cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); });
      rig.partes.forEach(p => { const [x, y] = pt(p), sel = p.id === osso; cx.fillStyle = sel ? '#ffd76a' : temChave(p.id, frame) ? '#ffb347' : '#2f8cff'; cx.strokeStyle = '#000'; cx.beginPath(); cx.arc(x, y, sel ? 5 : 3.5, 0, 7); cx.fill(); cx.stroke(); });
    }
  }
  // ---------- painéis ----------
  function listaUi() {
    const prof = p => (p.pai ? 1 + prof(bone(p.pai)) : 0);
    q('aLista').innerHTML = rig.partes.map(p => `<div data-o="${p.id}" class="${p.id === osso ? 'on' : ''}" style="padding-left:${6 + prof(p) * 14}px"><b class="${temChave(p.id, frame) ? 'k' : ''}"></b>${p.nome}</div>`).join('');
    q('aNomeOsso').textContent = bone(osso).nome;
  }
  function numUi() {
    const v = pose()[osso], m = { aR: 'r', aDx: 'dx', aDy: 'dy', aSx: 'sx', aSy: 'sy' };
    for (const [id, c] of Object.entries(m)) { const el = q(id); if (document.activeElement !== el) el.value = arred(v[c], 100); }
    document.querySelectorAll('.bM button').forEach(b => b.classList.toggle('on', b.id === { gira: 'mGira', move: 'mMove', pivo: 'mPivo' }[modo]));
  }
  function tlUi() {
    const a = anim(), n = a.n, T = q('aTLin'); T.style.gridTemplateColumns = `150px repeat(${n},${CW}px)`;
    let h = '<div class="c r h">Quadro</div>'; for (let f = 0; f < n; f++) h += `<div class="c h${f === frame ? ' cur' : ''}" data-f="${f}" data-o="">${f + 1}</div>`;
    for (const p of rig.partes) { h += `<div class="c r${p.id === osso ? ' on' : ''}" data-o="${p.id}" data-f="">${p.nome}</div>`; for (let f = 0; f < n; f++) { const k = temChave(p.id, f); h += `<div class="c${f === frame ? ' cur' : ''}${k ? ' k' : ''}${k && p.id === osso && f === frame ? ' sel' : ''}" data-f="${f}" data-o="${p.id}">${k ? '◆' : ''}</div>`; } }
    T.innerHTML = h;
  }
  function topUi() {
    const s = q('aSel'); s.innerHTML = Object.keys(anims).map(k => `<option${k === nome ? ' selected' : ''}>${k.replace(/</g, '&lt;')}</option>`).join('');
    const a = anim(); for (const [id, v] of [['aN', a.n], ['aFps', a.fps]]) if (document.activeElement !== q(id)) q(id).value = v; q('aInt').value = a.interp;
    for (const [i, v] of [['aW', rig.w], ['aH', rig.h], ['aLuz', rig.luz == null ? 225 : rig.luz]]) if (document.activeElement !== q(i)) q(i).value = v;
    q('aPlay').textContent = timer ? '■ Parar' : '▶ Tocar';
  }
  function ui() { if (!rig || !anim()) return; if (frame >= anim().n) frame = anim().n - 1; topUi(); listaUi(); numUi(); tlUi(); desenha(); }
  function vaiPara(f) { frame = Math.max(0, Math.min(anim().n - 1, f)); tmp = null; ui(); const c = q('aTL'), x = 150 + frame * CW; if (x > c.scrollLeft + c.clientWidth - CW) c.scrollLeft = x - c.clientWidth + 2 * CW; else if (x - 150 < c.scrollLeft) c.scrollLeft = Math.max(0, x - 150 - CW); }

  // ---------- tocar ----------
  function tocar() {
    if (timer) { clearInterval(timer); timer = 0; topUi(); return; }
    if (!q('aLoop').checked && frame >= anim().n - 1) frame = 0;
    timer = setInterval(() => { if (frame >= anim().n - 1) { if (q('aLoop').checked) frame = 0; else { tocar(); return; } } else frame++; tmp = null; ui(); }, 1000 / anim().fps); topUi();
  }
  const paraTocar = () => { if (timer) { clearInterval(timer); timer = 0; } };

  // ---------- mouse no desenho ----------
  const ptDe = e => { const r = cvA.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
  cvA.addEventListener('pointerdown', e => {
    if (!rig) return; paraTocar(); const [x, y] = ptDe(e), P = pose(), S = A.resolve(rig, P);
    let melhor = null, dm = 7 / zoom + 1e-9; rig.partes.forEach(p => { const d = Math.hypot(S[p.id].pivo[0] - x, S[p.id].pivo[1] - y); if (d < dm) { dm = d; melhor = p.id; } });
    if (!melhor) melhor = A.quemEm(rig, imgs, P, Math.floor(x), Math.floor(y));
    if (melhor) osso = melhor;
    guarda(true); const v = P[osso], pv = S[osso].pivo;
    drag = { modo, x0: x, y0: y, a0: Math.atan2(y - pv[1], x - pv[0]), v0: { ...v }, pv, base: S[osso].base, piv0: [...bone(osso).pivo] };
    try { cvA.setPointerCapture(e.pointerId); } catch (_) { } ui(); e.preventDefault();
  });
  cvA.addEventListener('pointermove', e => {
    if (!drag) return; const [x, y] = ptDe(e), d = drag, b = d.base;
    if (d.modo === 'gira') { let da = (Math.atan2(y - d.pv[1], x - d.pv[0]) - d.a0) * 180 / Math.PI; da = ((da + 540) % 360) - 180; let r = d.v0.r + da; r = e.shiftKey ? Math.round(r / 15) * 15 : Math.round(r); aplica(osso, { r }); }
    else if (d.modo === 'move') { const det = (b[0] * b[3] - b[1] * b[2]) || 1e-9, mx = x - d.x0, my = y - d.y0; aplica(osso, { dx: arred(d.v0.dx + (b[3] * mx - b[2] * my) / det, 2), dy: arred(d.v0.dy + (-b[1] * mx + b[0] * my) / det, 2) }); }
    else { const p = bone(osso); p.pivo = [arred(d.piv0[0] + x - d.x0, 2), arred(d.piv0[1] + y - d.y0, 2)]; salva(); }
    ui();
  });
  const solta = e => { if (drag) { drag = null; try { cvA.releasePointerCapture(e.pointerId); } catch (_) { } } };
  cvA.addEventListener('pointerup', solta); cvA.addEventListener('pointercancel', solta);

  // ---------- linha do tempo ----------
  const tl = q('aTL');
  function noTl(e) { const el = document.elementFromPoint(e.clientX, e.clientY); if (el && el.dataset && el.closest('#aTLin')) { if (el.dataset.o) osso = el.dataset.o; if (el.dataset.f !== '' && el.dataset.f !== undefined) vaiPara(+el.dataset.f); else ui(); } }
  tl.addEventListener('pointerdown', e => { paraTocar(); topUi(); scrub = true; noTl(e); });
  tl.addEventListener('pointermove', e => { if (scrub && e.buttons) { const el = document.elementFromPoint(e.clientX, e.clientY); if (el && el.dataset && el.dataset.f !== '' && el.dataset.f !== undefined && +el.dataset.f !== frame) vaiPara(+el.dataset.f); } });
  addEventListener('pointerup', () => { scrub = false; });
  q('aLista').addEventListener('click', e => { const d = e.target.closest('[data-o]'); if (d) { osso = d.dataset.o; ui(); } });

  // ---------- botões ----------
  const id = (i, fn) => q(i).addEventListener('click', fn);
  id('mGira', () => { modo = 'gira'; numUi(); aviso(dicaModo()); }); id('mMove', () => { modo = 'move'; numUi(); aviso(dicaModo()); }); id('mPivo', () => { modo = 'pivo'; numUi(); aviso(dicaModo()); });
  for (const [i, c] of [['aR', 'r'], ['aDx', 'dx'], ['aDy', 'dy'], ['aSx', 'sx'], ['aSy', 'sy']]) q(i).addEventListener('input', () => { const v = parseFloat(q(i).value); if (isNaN(v)) return; guarda(); aplica(osso, { [c]: v }); listaUi(); tlUi(); desenha(); });
  id('kOsso', () => { guarda(true); poeChave(osso, frame, pose()[osso]); salva(); ui(); });
  id('kTodos', () => { guarda(true); const P = pose(); rig.partes.forEach(p => poeChave(p.id, frame, P[p.id])); salva(); ui(); });
  id('kApaga', () => apagaChave(osso, frame));
  id('kZera', () => { guarda(true); poeChave(osso, frame, A.POSE0()); salva(); ui(); });
  id('pCopia', () => { copia = clona(pose()); aviso('Pose copiada.'); });
  id('pCola', () => { if (!copia) { aviso('Copie uma pose primeiro (Copiar pose).'); return; } guarda(true); rig.partes.forEach(p => poeChave(p.id, frame, copia[p.id])); salva(); ui(); });
  id('aPlay', tocar);
  q('aSel').addEventListener('change', () => { paraTocar(); nome = q('aSel').value; frame = 0; tmp = null; salva(); ui(); });
  const nomeUnico = base => { let n = base, i = 2; while (anims[n]) n = base + ' ' + i++; return n; };
  id('aNova', () => { const n = prompt('Nome da nova animação:', 'Nova'); if (!n) return; guarda(true); const k = nomeUnico(n.trim()); anims[k] = A.novaAnim(k, rig, 12); nome = k; frame = 0; salva(); ui(); });
  id('aDup', () => { const n = prompt('Nome da cópia:', nome + ' cópia'); if (!n) return; guarda(true); const k = nomeUnico(n.trim()), c = clona(anim()); c.nome = k; anims[k] = c; nome = k; salva(); ui(); });
  id('aRen', () => { const n = prompt('Novo nome:', nome); if (!n || n.trim() === nome) return; guarda(true); const k = nomeUnico(n.trim()), c = anim(); c.nome = k; const novo = {}; for (const [kk, v] of Object.entries(anims)) novo[kk === nome ? k : kk] = v; anims = novo; nome = k; salva(); ui(); });
  id('aDel', () => { if (Object.keys(anims).length < 2) { aviso('Precisa sobrar pelo menos uma animação.'); return; } if (!confirm('Apagar a animação "' + nome + '"?')) return; guarda(true); delete anims[nome]; nome = Object.keys(anims)[0]; frame = 0; salva(); ui(); });
  q('aN').addEventListener('change', () => { guarda(true); anim().n = Math.max(2, Math.min(120, parseInt(q('aN').value) || 12)); if (frame >= anim().n) frame = anim().n - 1; salva(); ui(); });
  q('aFps').addEventListener('change', () => { guarda(true); anim().fps = Math.max(1, Math.min(60, parseInt(q('aFps').value) || 12)); if (timer) { tocar(); tocar(); } salva(); ui(); });
  q('aInt').addEventListener('change', () => { guarda(true); anim().interp = q('aInt').value; salva(); ui(); });
  for (const i of ['aW', 'aH']) q(i).addEventListener('change', () => tamanho(parseInt(q('aW').value), parseInt(q('aH').value)));
  q('aLuz').addEventListener('change', () => { const v = parseFloat(q('aLuz').value); if (isNaN(v)) return; guarda(true); rig.luz = ((v % 360) + 360) % 360; salva(); ui(); });
  for (const i of ['aCeb', 'aVeOssos', 'aLuzFixa']) q(i).addEventListener('change', desenha);
  id('aFecha', () => { paraTocar(); q('anim').classList.remove('on'); });

  // ---------- exportar / salvar ----------
  function baixa(nomeArq, url) { if (typeof download === 'function') download(nomeArq, url); else { const a = document.createElement('a'); a.href = url; a.download = nomeArq; a.click(); } }
  const limpaNome = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_').toLowerCase();
  id('aExpPng', () => {
    const a = anim(), W = rig.w, H = rig.h, esp = q('aEsp').checked, c = document.createElement('canvas'); c.width = W * a.n; c.height = H * (esp ? 2 : 1); const x = c.getContext('2d'), t = document.createElement('canvas'); t.width = W; t.height = H;
    for (let f = 0; f < a.n; f++) {
      t.getContext('2d').putImageData(new ImageData(A.renderiza(rig, imgs, A.poseEm(a, f, rig)), W, H), 0, 0); x.drawImage(t, f * W, 0);
      if (esp) { x.save(); x.translate(f * W + W, H); x.scale(-1, 1); x.drawImage(t, 0, 0); x.restore(); }
    }
    c.toBlob(b => { baixa('anim_' + limpaNome(nome) + '_' + a.n + 'q_' + W + 'x' + H + (esp ? '_SW-SE' : '_SW') + '.png', URL.createObjectURL(b)); aviso('Exportado: ' + a.n + ' quadros de ' + W + '×' + H + (esp ? ', linha de cima = SW, de baixo = SE (espelho).' : '.')); });
  });
  id('aLeva', () => {   // vira um desenho do editor: quadros lado a lado numa camada, para retocar à mão
    const a = anim(), W = rig.w, H = rig.h; paraTocar();
    if (!confirm('Vai criar um desenho novo no editor de pixel (' + (W * a.n) + '×' + H + ') com os ' + a.n + ' quadros de "' + nome + '" lado a lado.' + String.fromCharCode(10, 10) + 'O desenho que está aberto no editor agora será SUBSTITUÍDO (se quiser guardá-lo, volte e use "Salvar projeto" antes).' + String.fromCharCode(10, 10) + 'Continuar?')) return;
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    novoDoc(W * a.n, H); const l = layers[0]; l.nome = 'Quadros - ' + nome;
    for (let f = 0; f < a.n; f++) { t.getContext('2d').putImageData(new ImageData(A.renderiza(rig, imgs, A.poseEm(a, f, rig)), W, H), 0, 0); l.x.drawImage(t, f * W, 0); }
    l.sujo = true; q('anim').classList.remove('on'); camadasUi(); ajusta(); redraw(); salvaAuto();
  });
  id('aSalva', () => { baixa('animacoes_' + RIGS[qual].arq + '.anim.json', URL.createObjectURL(new Blob([JSON.stringify({ versao: 1, rig, anims })], { type: 'application/json' }))); aviso('Animações salvas (inclui o esqueleto com os pivôs).'); });
  id('aAbre', () => q('aFile').click());
  q('aFile').addEventListener('change', () => { const f = q('aFile').files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const j = JSON.parse(r.result); if (!j.anims || !j.rig) throw 0; guarda(true); paraTocar(); imgs = {}; await carregaRig(j.rig); anims = j.anims; nome = Object.keys(anims)[0]; frame = 0; salva(); fit(); ui(); aviso('Animações abertas.'); } catch (e) { alert('Esse arquivo não é de animações do editor.'); } q('aFile').value = ''; }; r.readAsText(f); });

  // ---------- teclado (enquanto a tela de animação está aberta, o editor não recebe as teclas) ----------
  addEventListener('keydown', e => {
    if (!q('anim').classList.contains('on')) return;
    e.stopImmediatePropagation();
    const t = e.target, campo = t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
    if (campo) { if (e.key === 'Enter' || e.key === 'Escape') t.blur(); return; }
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey; let ok = true;
    if (ctrl && k === 'z') (e.shiftKey ? refaz : desfaz)(); else if (ctrl && k === 'y') refaz();
    else if (ctrl && k === 'c') q('pCopia').click(); else if (ctrl && k === 'v') q('pCola').click();
    else if (k === ' ') tocar(); else if (k === 'arrowright') { paraTocar(); vaiPara(frame + 1); } else if (k === 'arrowleft') { paraTocar(); vaiPara(frame - 1); }
    else if (k === 'home') vaiPara(0); else if (k === 'end') vaiPara(anim().n - 1);
    else if (k === 'i') (e.shiftKey ? q('kTodos') : q('kOsso')).click();
    else if (k === 'delete' || k === 'backspace') apagaChave(osso, frame);
    else if (k === 'g') q('mGira').click(); else if (k === 'm') q('mMove').click();
    else ok = false;
    if (ok) e.preventDefault();
  }, true);
  addEventListener('resize', () => { if (q('anim').classList.contains('on')) fit(); });

  // ---------- abrir a tela ----------
  let pronto = null;
  q('aPers').innerHTML = Object.entries(RIGS).map(([k, v]) => '<option value="' + k + '"' + (k === qual ? ' selected' : '') + '>' + v.nome + '</option>').join('');
  q('aPers').addEventListener('change', async () => {
    const nv = q('aPers').value; if (!RIGS[nv] || nv === qual) return; paraTocar(); clearTimeout(tSalva); try { localStorage.setItem(LS, JSON.stringify({ rig, anims, nome, vistos })); localStorage.setItem('pixel_editor_anim_qual', nv); } catch (e) { }
    qual = nv; LS = RIGS[qual].ls; imgs = {}; undoA.length = redoA.length = 0; tmp = null; copia = null; pronto = null; await inicia(); frame = 0; fit(); ui(); aviso('Personagem: ' + RIGS[qual].nome);
  });
  function inicia() {
    if (pronto) return pronto;
    return pronto = (async () => {
      let salvo = null; try { salvo = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { }
      const RIG_PADRAO = RIGS[qual].rig;
      const velho = salvo && salvo.rig && qual === 'base' && (salvo.rig.versao || 0) < (RIG_PADRAO.versao || 0);   // esqueleto novo do personagem base (ex.: ganhou antebraço): usa o novo e mantém as animações
      const r0 = clona(salvo && salvo.rig && salvo.rig.partes && !velho ? salvo.rig : RIG_PADRAO);
      // esqueleto salvo antes da sombra dinâmica: ganha a peça nova (mesmo tamanho/posição) sem perder pivôs nem animações
      for (const pp of RIG_PADRAO.partes) if (pp.sombra) { const sp = r0.partes.find(p => p.id === pp.id); if (sp && !sp.sombra && sp.w === pp.w && sp.h === pp.h) { sp.img = pp.img; sp.sombra = clona(pp.sombra); } }
      if (r0.luz == null) r0.luz = RIG_PADRAO.luz == null ? 225 : RIG_PADRAO.luz;
      await carregaRig(r0);
      if (salvo && salvo.anims && Object.keys(salvo.anims).length) { anims = salvo.anims; nome = anims[salvo.nome] ? salvo.nome : Object.keys(anims)[0]; }
      else { anims = {}; nome = 'Sentar'; }
      for (const a of Object.values(anims)) for (const p of r0.partes) if (!a.chaves[p.id] || !Object.keys(a.chaves[p.id]).length) a.chaves[p.id] = { 0: { r: 0, dx: 0, dy: 0, sx: 1, sy: 1 } };   // ossos novos começam em repouso
      // animações iniciais novas aparecem sozinhas (uma vez só: se você apagar uma, ela não volta)
      vistos = (salvo && salvo.vistos) || (salvo && salvo.anims ? ['Parado', 'Sentar', 'Pular', 'Cair'] : []);
      ANIM_PRESETS(rig).forEach(a => { if (!vistos.includes(a.nome)) { vistos.push(a.nome); if (!anims[a.nome]) anims[a.nome] = a; } });
      salva();
    })();
  }
  q('bAnim').addEventListener('click', async () => { await inicia(); q('anim').classList.add('on'); frame = 0; requestAnimationFrame(() => { fit(); ui(); aviso(dicaModo()); }); });
  window.__anim = { inicia, estado: () => ({ rig, anims, nome, frame, osso }), ui, vaiPara };   // para testes
})();
