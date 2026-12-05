// Controles de toque do mundo_mapa.html (só o jogo do mapa grande).
// Não cria um sistema de movimento novo: o joystick escreve no objeto `keys` (o mesmo
// do WASD/setas), então andar, correr, dirigir o carro e a colisão usam o código que já
// existe. AGIR = interagir() (o mesmo do E e do clique no mouse), SOCAR = LUTA.soco()
// (o mesmo do Q). A interface só aparece em aparelho de toque (CSS com
// pointer:coarse, injetado pelo faz_mundo_mapa.mjs); no desktop com mouse ela
// fica escondida. Como reforço, este arquivo marca <html> com a classe `toque`
// quando há toque e reavalia em resize/orientationchange, para os controles
// voltarem ao girar a tela — e solta o joystick se ele estiver sendo segurado
// na hora da rotação, para as teclas não ficarem presas.
(function () {
  'use strict';
  var joy = document.getElementById('tq-joy');
  if (!joy) return;
  var knob = document.getElementById('tq-knob');
  var temKeys = typeof keys !== 'undefined';
  function limpaTeclas() { if (!temKeys) return; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; }
  function aplica(dx, dy) {
    if (!temKeys) return;
    keys.KeyD = dx > 0.28; keys.KeyA = dx < -0.28;
    keys.KeyS = dy > 0.28; keys.KeyW = dy < -0.28;
  }
  // ---- joystick virtual (canto inferior esquerdo) ----
  var pid = null, cx = 0, cy = 0, RAIO = 44;
  function centro() { var r = joy.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function move(e) {
    if (e.pointerId !== pid) return;
    var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
    if (d > RAIO) { dx = dx / d * RAIO; dy = dy / d * RAIO; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    aplica(dx / RAIO, dy / RAIO);
  }
  joy.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (pid !== null) return;
    pid = e.pointerId;
    var c = centro(); cx = c[0]; cy = c[1];
    try { joy.setPointerCapture(pid); } catch (err) { /* sem captura: o dedo fora do círculo solta */ }
    move(e);
  });
  joy.addEventListener('pointermove', move);
  function fim(e) { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; limpaTeclas(); }
  joy.addEventListener('pointerup', fim);
  joy.addEventListener('pointercancel', fim);
  joy.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // ---- botões de ação (canto inferior direito) ----
  function botao(id, fn) {
    var b = document.getElementById(id);
    if (!b) return;
    b.addEventListener('click', function (e) { e.preventDefault(); b.blur(); fn(b); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  botao('tq-agir', function () { if (typeof interagir === 'function') interagir(); });
  botao('tq-soco', function () { if (typeof LUTA !== 'undefined' && LUTA.soco) LUTA.soco(performance.now()); });
  botao('tq-corre', function (b) {
    if (typeof CORRE_ON === 'undefined') return;
    CORRE_ON = !CORRE_ON; b.classList.toggle('on', CORRE_ON);
  });
  botao('tq-zp', function () { if (typeof K !== 'undefined') K = Math.max(1, Math.min(4, K + 1)); });
  botao('tq-zm', function () { if (typeof K !== 'undefined') K = Math.max(1, Math.min(4, K - 1)); });
  // se o Shift ligar/desligar a corrida no teclado, o botão acompanha
  addEventListener('keydown', function (e) {
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && typeof CORRE_ON !== 'undefined') {
      var b = document.getElementById('tq-corre');
      if (b) setTimeout(function () { b.classList.toggle('on', CORRE_ON); }, 0);
    }
  });
  // ---- manter os controles visíveis ao girar a tela ----
  // A classe `toque` no <html> só ADICIONA visibilidade (#toque vira block pelo
  // CSS); ela nunca esconde nada. Em aparelho sem toque ela não é marcada e o
  // CSS (pointer:coarse) também não vale, então o desktop continua sem controles.
  var mqToque = (typeof matchMedia === 'function') ? matchMedia('(pointer:coarse), (any-pointer:coarse)') : null;
  function temToque() {
    if (mqToque && mqToque.matches) return true;
    if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) return true;
    return ('ontouchstart' in window);
  }
  function avaliaToque() { document.documentElement.classList.toggle('toque', temToque()); }
  function soltaJoystick() { pid = null; knob.style.transform = ''; limpaTeclas(); }
  avaliaToque();
  addEventListener('resize', function () { avaliaToque(); if (pid !== null) soltaJoystick(); });
  addEventListener('orientationchange', function () { avaliaToque(); soltaJoystick(); });
  if (mqToque && mqToque.addEventListener) mqToque.addEventListener('change', avaliaToque);
})();
