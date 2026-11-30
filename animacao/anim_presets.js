// Animações iniciais do manequim (rascunhos para o dono ajustar no editor). poses: { quadro: { osso: { r, dx, dy, sx, sy } } }; osso que não aparece = repouso.
const ANIM_PRESETS = rig => {
  const mk = (nome, n, fps, interp, poses) => {
    const a = { nome, n, fps, interp, chaves: Object.fromEntries(rig.partes.map(p => [p.id, {}])) };
    for (const [f, po] of Object.entries(poses)) for (const p of rig.partes) a.chaves[p.id][f] = Object.assign({ r: 0, dx: 0, dy: 0, sx: 1, sy: 1 }, po[p.id]);
    return a;
  };
  const agacha = { raiz: { dy: 3 }, Ecoxa: { sy: .8 }, Dcoxa: { sy: .8 }, tronco: { r: -3 }, bracoE: { r: 30 }, bracoD: { r: -30 } };
  const sentado = { raiz: { dy: 5 }, Ecoxa: { sy: .4 }, Dcoxa: { sy: .4 }, Ecanela: { r: 10 }, Dcanela: { r: -10 }, tronco: { r: -6 }, cabeca: { r: 3 }, bracoE: { r: -18 }, bracoD: { r: 18 } };
  const caido = { raiz: { r: 86, dx: -8, dy: 7 }, bracoE: { r: 30 }, bracoD: { r: -20 }, cabeca: { r: -10 }, Ecoxa: { r: 8 }, Dcoxa: { r: -6 } };
  return [
    mk('Parado', 8, 6, 'degraus', { 0: {}, 4: { cabeca: { dy: 1 }, bracoE: { dy: 1 }, bracoD: { dy: 1 } } }),
    mk('Sentar', 10, 10, 'suave', { 0: {}, 3: { raiz: { dy: 4 }, Ecoxa: { sy: .55 }, Dcoxa: { sy: .55 }, tronco: { r: -5 }, bracoE: { r: -10 }, bracoD: { r: 10 } }, 9: sentado }),
    mk('Pular', 12, 12, 'suave', {
      0: {}, 2: agacha,
      4: { raiz: { dy: -10 }, Ecoxa: { sy: .75, r: -6 }, Dcoxa: { sy: .75, r: 6 }, bracoE: { r: -140 }, bracoD: { r: 140 }, cabeca: { r: -3 } },
      6: { raiz: { dy: -14 }, Ecoxa: { sy: .7, r: -8 }, Dcoxa: { sy: .7, r: 8 }, bracoE: { r: -150 }, bracoD: { r: 150 }, cabeca: { r: -4 } },
      8: { raiz: { dy: -8 }, Ecoxa: { sy: .8, r: -4 }, Dcoxa: { sy: .8, r: 4 }, bracoE: { r: -90 }, bracoD: { r: 90 } },
      10: agacha, 11: {} }),
    // copiada do vídeo "morrendo.mp4" (manequim 3D): em pé, cambaleia, joelhos cedem, ajoelha, cai de costas, deitado com os joelhos levantados
    mk('Morrer', 8, 6, 'suave', {
      0: { bracoE: { r: 20 }, bracoD: { r: -20 } },
      1: { raiz: { r: 10, dx: 1, dy: 2 }, tronco: { r: 6 }, cabeca: { r: -8 }, bracoE: { r: 60 }, bracoD: { r: -30 }, Ecoxa: { r: 30 }, Ecanela: { r: -30 } },
      2: { raiz: { dy: 3 }, tronco: { r: -4 }, bracoE: { r: 40 }, bracoD: { r: -35 }, Ecoxa: { r: 22 }, Ecanela: { r: -18 }, Dcoxa: { r: -4 } },
      3: { raiz: { dy: 6 }, tronco: { r: 6 }, bracoE: { r: 45 }, bracoD: { r: -40 }, Ecoxa: { sy: .7, r: 20 }, Ecanela: { r: -25 }, Dcoxa: { sy: .7, r: -10 }, Dcanela: { r: 15 } },
      4: { raiz: { dy: 9 }, tronco: { r: 2 }, bracoE: { r: 50 }, bracoD: { r: -45 }, Ecoxa: { sy: .55, r: 14 }, Ecanela: { r: -35 }, Dcoxa: { sy: .55, r: -10 }, Dcanela: { r: 25 } },
      5: { raiz: { dy: 12 }, tronco: { r: -3 }, bracoE: { r: 55 }, bracoD: { r: -55 }, Ecoxa: { sy: .4 }, Ecanela: { r: -60 }, Dcoxa: { sy: .4 }, Dcanela: { r: 60 } },
      6: { raiz: { r: -82, dx: 1, dy: 8 }, bracoE: { r: 70 }, bracoD: { r: -70 }, Ecoxa: { r: -40 }, Ecanela: { r: 50 }, Dcoxa: { r: -55 }, Dcanela: { r: 50 } },
      7: { raiz: { r: -105, dx: 1, dy: 9 }, bracoE: { r: 70 }, bracoD: { r: -60 }, Ecoxa: { r: -45 }, Ecanela: { r: 55 }, Dcoxa: { r: -60 }, Dcanela: { r: 55 } } }),
    // andar de frente (vista S), COPIADO do vídeo "andando.mp4" (manequim 3D, câmera de frente): 8 poses do ciclo de ~1 s, medidas na imagem (altura do pé, abertura, ângulo e encurtamento dos braços, balanço do corpo)
    mk('Andar (vídeo)', 8, 8, 'suave', {
      0: { raiz: { dx: -0.9, dy: -0.8 }, Ecoxa: { r: -4.9, sy: 1 }, Ecanela: { sy: 1 }, Dcoxa: { r: -2.5, sy: 0.79 }, Dcanela: { sy: 0.69 }, bracoE: { r: -1.9, sy: 0.87 }, bracoD: { r: -6.5, sy: 0.98 } },
      1: { raiz: { dx: -0.5, dy: -1.4 }, Ecoxa: { r: -3, sy: 0.93 }, Ecanela: { sy: 0.9 }, Dcoxa: { r: -1.7, sy: 0.97 }, Dcanela: { sy: 0.96 }, bracoE: { r: 0.9, sy: 0.93 }, bracoD: { r: -11.1, sy: 0.88 } },
      2: { raiz: { dx: 0.5, dy: -0.2 }, Ecoxa: { r: 2, sy: 0.81 }, Ecanela: { sy: 0.72 }, Dcoxa: { r: 0.2, sy: 0.99 }, Dcanela: { sy: 0.99 }, bracoE: { r: 7, sy: 0.97 }, bracoD: { r: -4.4, sy: 0.68 } },
      3: { raiz: { dx: 0.9, dy: -0.1 }, Ecoxa: { r: 4.3, sy: 0.73 }, Ecanela: { sy: 0.61 }, Dcoxa: { r: 4.4, sy: 1.04 }, Dcanela: { sy: 1.06 }, bracoE: { r: 7.3, sy: 1 }, bracoD: { r: -1.6, sy: 0.72 } },
      4: { raiz: { dx: 0.8, dy: -0.9 }, Ecoxa: { r: 4.3, sy: 0.79 }, Ecanela: { sy: 0.69 }, Dcoxa: { r: 4.8, sy: 1 }, Dcanela: { sy: 1 }, bracoE: { r: 7.6, sy: 0.93 }, bracoD: { r: -1.6, sy: 0.93 } },
      5: { raiz: { dx: 0.1, dy: -1.3 }, Ecoxa: { r: 2.8, sy: 0.97 }, Ecanela: { sy: 0.96 }, Dcoxa: { r: 1, sy: 0.93 }, Dcanela: { sy: 0.9 }, bracoE: { r: 2.9, sy: 0.78 }, bracoD: { r: 2.5, sy: 0.96 } },
      6: { raiz: { dx: -0.4, dy: -0.6 }, Ecoxa: { r: 0.5, sy: 0.99 }, Ecanela: { sy: 0.99 }, Dcoxa: { r: -1.7, sy: 0.81 }, Dcanela: { sy: 0.72 }, bracoE: { r: -4.1, sy: 0.67 }, bracoD: { r: 6.9, sy: 0.93 } },
      7: { raiz: { dx: -1.2, dy: 0 }, Ecoxa: { r: -6, sy: 1.04 }, Ecanela: { sy: 1.06 }, Dcoxa: { r: -4.4, sy: 0.73 }, Dcanela: { sy: 0.61 }, bracoE: { r: -3.9, sy: 0.74 }, bracoD: { r: -0.3, sy: 1 } } }),
    // combo de socos copiado do vídeo "combo de socos.mp4" (manequim 3D com os ossos à mostra; o ciclo dura ~2,5 s: guarda, giro, socos para a esquerda, braços subindo para a direita, volta à guarda).
    // 12 poses escolhidas do ciclo e adaptadas ao desenho de frente: o giro do corpo vira inclinação do tronco, e os braços giram no plano da tela.
    mk('Combo de socos', 12, 8, 'linear', {
      0: { raiz: { dy: 1 }, Ecoxa: { r: 7, sy: .95 }, Dcoxa: { r: -6, sy: .95 }, bracoE: { r: 35 }, antebE: { r: 150 }, bracoD: { r: -35 }, antebD: { r: -150 } },
      1: { raiz: { dy: 2 }, Ecoxa: { r: 9, sy: .88 }, Dcoxa: { r: -7, sy: .88 }, tronco: { r: -3 }, bracoE: { r: 40 }, antebE: { r: 145 }, bracoD: { r: -40 }, antebD: { r: -145 } },
      2: { raiz: { dy: 2, dx: -.5 }, Ecoxa: { r: 9, sy: .88 }, Dcoxa: { r: -7, sy: .88 }, tronco: { r: -6 }, bracoE: { r: 45 }, antebE: { r: 130 }, bracoD: { r: -45 }, antebD: { r: -130 } },
      3: { raiz: { dy: 1, dx: -1 }, Ecoxa: { r: 14, sy: .9 }, Dcoxa: { r: -5, sy: .92 }, tronco: { r: 8 }, bracoE: { r: 90 }, antebE: { r: 5 }, bracoD: { r: -30 }, antebD: { r: -140 } },
      4: { raiz: { dy: 1, dx: -1 }, Ecoxa: { r: 16, sy: .9 }, Dcoxa: { r: -5, sy: .92 }, tronco: { r: 12 }, bracoE: { r: 110 }, antebE: { r: -20 }, bracoD: { r: -50 }, antebD: { r: -140 } },
      5: { raiz: { dy: 1, dx: 1 }, Ecoxa: { r: 20, sy: .88 }, Dcoxa: { r: -4, sy: .95 }, tronco: { r: 12 }, bracoE: { r: 100 }, antebE: { r: 0 }, bracoD: { r: -45 }, antebD: { r: -150 } },
      6: { raiz: { dy: 1, dx: 1 }, Ecoxa: { r: 24, sy: .85 }, Dcoxa: { r: -4, sy: .95 }, tronco: { r: 14 }, bracoE: { r: 95 }, antebE: { r: 5 }, bracoD: { r: 70 }, antebD: { r: 20 } },
      7: { raiz: { dx: .5 }, Ecoxa: { r: 14, sy: .95 }, Dcoxa: { r: -4 }, tronco: { r: -5 }, bracoE: { r: 30 }, antebE: { r: 150 }, bracoD: { r: 20 }, antebD: { r: 10 } },
      8: { raiz: { dx: 1 }, Ecoxa: { r: 25, sy: .8 }, Ecanela: { r: 15 }, Dcoxa: { r: -5, sy: .95 }, tronco: { r: -8 }, bracoE: { r: -135 }, antebE: { r: -10 }, bracoD: { r: -150 }, antebD: { r: -5 } },
      9: { raiz: { dy: 1, dx: 1 }, Ecoxa: { r: 25, sy: .8 }, Ecanela: { r: 15 }, Dcoxa: { r: -5, sy: .95 }, tronco: { r: -10 }, bracoE: { r: -125 }, antebE: { r: -10 }, bracoD: { r: -140 }, antebD: { r: -5 } },
      10: { raiz: { dy: 1 }, Ecoxa: { r: 14, sy: .92 }, Dcoxa: { r: -5, sy: .95 }, tronco: { r: -6 }, bracoE: { r: 30 }, antebE: { r: -125 }, bracoD: { r: -105 }, antebD: { r: -5 } },
      11: { raiz: { dy: 1 }, Ecoxa: { r: 9, sy: .94 }, Dcoxa: { r: -6, sy: .95 }, tronco: { r: -3 }, bracoE: { r: 15 }, antebE: { r: -100 }, bracoD: { r: -70 }, antebD: { r: 50 } } }),
    mk('Cair', 12, 12, 'suave', {
      0: {}, 3: { raiz: { r: 30, dx: -2, dy: 2 }, tronco: { r: -8 }, bracoE: { r: 50 }, bracoD: { r: -50 }, cabeca: { r: -8 } },
      6: { raiz: { r: 60, dx: -4, dy: 6 }, bracoE: { r: 60 }, bracoD: { r: -60 }, cabeca: { r: -10 } }, 9: caido, 11: caido }),
  ];
};
if (typeof module !== 'undefined') module.exports = ANIM_PRESETS;
