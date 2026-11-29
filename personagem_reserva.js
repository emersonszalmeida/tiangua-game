// RESERVA do personagem: carregado só quando falta animacao3d/sprites_manifest.js (ex.: computador onde a pasta animacao3d ainda não veio pelo git).
// O personagem antigo (personagem.js) só sabe criar, andar e desenhar; aqui entram as funções da luta sem efeito, para o jogo rodar normalmente.
Object.assign(PERS, { combate() { }, hit() { }, preso() { return false; }, punch() { }, punchFrame() { return 0; }, die() { }, revive() { } });
