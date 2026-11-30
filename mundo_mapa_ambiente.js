//# Fonte da função ambiente() do mundo_mapa.html (luz do dia por lugar e lâmpadas). O faz_mundo_mapa.mjs copia este arquivo para dentro da página.
//# Edite AQUI (as linhas que começam com //# não vão para a página) e rode: node faz_mundo_mapa.mjs
function ambiente(now) {
  // LUZ POR LUGAR (dono, 2026-11-29: "da oficina para a rua a tela fica clara"): antes a tela inteira escurecia pela posição do personagem (dentro = 55% do dia na tela toda).
  // Agora a rua tem sempre a luz do dia e o piso de dentro da casa (marcado no editor, F2) e as paredes vistas por dentro têm sempre 55%, esteja o personagem onde estiver.
  const sem = !(window.DENTRO && window.DENTRO.size) || typeof ESCURECE_DENTRO !== 'function';   // sem piso marcado: a regra antiga
  dia += (luzDoDia() * (sem && !foraDeCasa() ? .55 : 1) - dia) * .03; const W = cv.width, H = cv.height, tt = d => (a, b) => Math.round(a + (b - a) * d), t = tt(dia), td = tt(sem ? dia : dia * LUZ_PORTA.dentro / 100);   // LUZ_PORTA.dentro: quanto da luz do dia chega dentro de casa (aba Luz do F2)
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(' + t(95, 225) + ',' + t(102, 225) + ',' + t(135, 232) + ')'; ctx.fillRect(0, 0, W, H);
  if (!sem) { const fr = (a, b) => Math.round(255 * td(a, b) / t(a, b)); ESCURECE_DENTRO(ctx, W, H, 'rgb(' + fr(95, 225) + ',' + fr(102, 225) + ',' + fr(135, 232) + ')'); }   // dentro: multiplica de novo pela diferença (dentro/fora)
  window.AGORA_LUZ = now;   // o pisca de cada lâmpada neste quadro (a luz das outras entra pela porta quando ela apaga)
  const diaL = sem ? dia : dia * .55;   // as lâmpadas estão dentro de casa: a força delas segue a luz de dentro
  // A lâmpada CLAREIA a cor que já está ali ('color-dodge', multiplica o brilho) em vez de somar laranja por cima: o carro continua vermelho, a caixa marrom, o preto preto — só um leve tom quente (dono, 2026-11-30: "tá deixando tudo amarelado")
  ctx.globalCompositeOperation = 'color-dodge';
  for (const L of LUZES) { const px = W / 2 + (sxm(L.x, L.y) - hsx) * K, py = H / 2 + (sym(L.x, L.y) - L.z - hsy) * K, r = L.r * K, f = L.pisca ? luzPisca(now) : 1, forca = f * Math.max(0, 1 - diaL * 1.7), g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(132,120,102,' + forca + ')'); g.addColorStop(1, 'rgba(132,120,102,0)'); LUZ_PINTA(L, g, px - r, py - r, 2 * r, W, H, forca); }
  ctx.restore();
}
