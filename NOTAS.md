# Jogo pixel art isométrico — notas para continuar

Última atualização: 2026-11-17. Este arquivo existe para você (ou o Claude) retomar de outro computador sem perder nada.

## Mudança de rumo (2026-11-17)
- O projeto passou a se chamar **"jogo pixelart isometrico"**. O dono **não vai mais usar o mapa de Tianguá** (`index.html`, `map.js`, `osm.json`, `build.mjs` e a parte "Mapa (OpenStreetMap)" abaixo ficam só como histórico).
- O foco agora é a **casa** no editor `chao.html` (paredes, cantos, portas animadas, peças desenhadas pelo dono no editor-pixel). Ver os commits de 10 a 17/11 para as regras de encaixe dos cantos (V/L/</>, T, porta média) e a porta animada (desenho18).
- `pl_skin.mjs`: experimento de skin do personagem pela API do PixelLab (chave em `.pixellab_secret`, fora do git). Ainda não gerou nada.

## ▶ GERADORES EM DIA (2026-11-30) — LER PRIMEIRO
- O que foi editado à mão nos arquivos gerados em casa agora está nas **fontes**; rodar `node faz_mundo.mjs` (gera `mundo.html` e `sprites_jogo.js`) e `node faz_mundo_mapa.mjs` (gera `mundo_mapa.html`, `carro_mapa.js`, `terreno_motor_mapa.js`) reproduz o jogo atual sem nenhuma linha diferente.
- **NÃO editar à mão** os arquivos gerados. Onde mexer: `ambiente()` (luz do dia por lugar, lâmpadas) → `mundo_mapa_ambiente.js`; molde das paredes para a luz (`SPR_PAREDE`) → `chao.html`; lâmpadas, desvio ao descer e sombra do carro → `faz_mundo_mapa.mjs` (a sombra em si: `mundo_mapa_carros.js`).
- `faz_mundo_sprites.mjs` tinha sido gravado com o conteúdo duplicado e sem as barras de `<\/script>` (não rodava): corrigido.
- A pasta `animacao3d` (e `pintura`, `animacao`, `carros`) está no git desde 2026-11-30 (commit cb8790b).

## ▶ JOGO SEM A PASTA animacao3d (2026-11-29)
- O jogo é o `mundo_mapa.html` (duplo clique). O personagem novo precisa de `animacao3d/sprites_manifest.js`, que ainda NÃO está no git (pasta `animacao3d` só no computador do trabalho).
- Sem esse arquivo, `mundo_mapa.html` e `mundo.html` usam sozinhos o personagem ANTIGO (`sprites7.js`/`idles.js`/`personagem.js` + `personagem_reserva.js`), sem soco/dano/morte: o resto do jogo funciona igual. Com o arquivo presente, nada muda.
- Pendente: no computador do trabalho, commitar e enviar `animacao3d/sprites_manifest.js` (ou a pasta toda).

## ▶ DEPOIS DA LUZ DO QUARTO (2026-11-29, à noite)
- **Lâmpadas:** quarto r 380 (pisca), oficina r 480 em (12,5; 12,0) sem piscar (Luz 2 no F2). A luz de cada lâmpada fica só no piso marcado como dentro (F2); nas beiradas sem parede (portão) sai um pouco e some; luz que sai por porta/beirada não se soma onde outra lâmpada já ilumina.
- **Personagem** recebe só 35% da luz das lâmpadas (`LUZ_NO_PERS`); os NPCs ainda recebem a luz cheia.
- **Luz do dia por lugar** (`ESCURECE_DENTRO` em `mundo_mapa_editor.js`, chamada no `ambiente()` do `mundo_mapa.html`): a rua sempre com a luz do dia, o piso de dentro (F2) sempre a 55%; porta aberta deixa a claridade entrar. O texto do `ambiente()` fica em `mundo_mapa_ambiente.js` (o `faz_mundo_mapa.mjs` copia para a página).
- **Carros:** sombra = pegada do carro girada (`sombraCarro` em `mundo_mapa_carros.js`); ao descer do carro, se a porta der em parede, o personagem vai para o ponto livre mais perto do mesmo lado (`desprende` em `carro_mapa.js`).
- Pendente: talvez reduzir a luz nos NPCs; talvez apagar de dia a luz da lâmpada que sai pela porta.

## ▶ LUZ DO QUARTO — onde parou (2026-11-29)
- Tudo em `LUZ_PINTA` (`mundo_mapa_editor.js`), chamada pelo `mundo_mapa.html` para cada lâmpada (passa a força a0 da luz).
- **Molde pelos pixels:** a cada quadro o `itensCasa` grava em `window.SPR_PAREDE` cada peça de parede/coluna desenhada (imagem, posição, profundidade d e a parede/vértice dono). A luz do cômodo = piso da sala + FACE das peças de dentro (sem o contorno escuro do topo), montado na ordem de desenho; as peças de fora apagam a luz nos pixels delas (porta aberta: o vão transparente da imagem deixa passar).
- **Luz que sai pela porta aberta:** faixa RETA (bordas paralelas) que sai do pé de cada batente (cantos lidos do desenho da porta por `cantosDoVao`), começa na linha da parede, some aos poucos (FUNDO = 1,8 tile) e cresce com a animação da porta (fechada = sem luz). Qualquer parede/pilar desenhado por cima esconde a faixa.
- Aprovado pelo dono: luz da porta reta, sem luz acima da porta, contorno do topo escuro, sem vazamento na parede da oficina. Testar no jogo: a lâmpada pisca de propósito (`pisca: true`).
- O gancho do `SPR_PAREDE` está no `chao.html` (fonte); os geradores levam para `mundo.html` e `mundo_mapa.html`.

## ▶ CASA: FOLHA FINAL (2026-11-19) — LER PRIMEIRO
- **Uma única fonte de arte:** `arte_casa/casa/casa_folha_final.png` (o dono exporta do editor-pixel e sobrescreve este arquivo; o git guarda as versões antigas — todas as folhas `exportado_*`, `desenho17..22`, `portas_animadas` etc. foram APAGADAS de propósito a pedido dele).
- **Extrator:** `node casa_pecas_extrai2.mjs` (sem argumento) lê essa folha, regera `casa_pecas_dados.js` e uma PNG por peça em `arte_casa/casa/pecas/<tipo>/` (1_paredes, 2_colunas, 3_porta_alta, 4_porta_media, 5_porta_media_perna_alta), cada pasta com `_folha.png` para abrir no editor. Posições fixas (caixas exatas) no próprio script.
- **Jogo:** `chao.html?novo&demoporta`. Só o sistema de COLUNAS (o modo antigo com peças de canto foi removido): paredes soltas aparadas (62 px) + uma coluna por vértice. **REGRA DAS COLUNAS (dono, 2026-11-19; só existem ^, V e paredes x/y — T, X, < e > não são considerados):** forma ^ (braços R+D) = `C_RD`; forma V (SÓ com exatamente 2 paredes, L+U; com 3 ou 4 não é V) = `C_O`; o ^ vale com 2, 3 ou 4 paredes; parede ↘ que não forma ^ nem V = `C_RU`; parede ↙ que não forma ^ nem V = `C_LD`. Quando há parede x e y ao mesmo tempo sem ser ^ nem V, manda a parede da FRENTE (a que sai do vértice para baixo na tela): com braço R vale C_RU, senão C_LD. Alta se algum braço é alto/porta alta, senão média. x (↘) começa no vértice e vai para a direita, y (↙) para a esquerda.
- **Folha em GRADE (2026-11-19, 2ª versão):** células de 66x127 px (passo), fundo azul 41,128,185 vira transparente; **cada célula é UM objeto** (as partes dele sempre vão juntas). Linha 1: x_A,y_A,x_M,y_M,x_C,y_C + 4 colunas altas; linha 2: x_DA,y_DA, batentes médios (x,y), batentes com perna alta (x,y), 4 colunas médias; linha 3 (↙ y) e 4 (↘ x): 5 quadros da porta alta, 5 da porta média (`_DMP_f1..5`, tudo junto num objeto) e 5 da porta média com perna alta (`_DMT_f1..5`). Quadro alto 62x123 em (1,1) da célula, médio 62x57 em (1,67): âncoras x -1,92/-1,26, y 63,92/63,26.
- **Portas:** alta animada `x_DA_f1..5`/`y_DA_f1..5`; MÉDIA animada (porta da frente vira média com o personagem na sala): `_DMP_f1..5`; encostada em parede alta no começo: `_DMT_f1..5` (perna alta). Mesma animação (`quadroDaPorta`, abre a ~1,3 tile). `_DMB`/`_DMTB` = só os batentes (= quadro 5), sem uso.
- Projeto do editor (não é o final): `arte_casa/em_andamento/desenho20_2026-11-18.pixel.json`.

## O que era o projeto (antes, só histórico)
Jogo de clãs multiplayer no mapa real do centro de **Tianguá (CE)**. As **praças** são os objetivos.
- Disputa em horário marcado, no modelo dos castelos do *Warspear Online*: 4 portões/ruas de entrada; clãs de fora matam um chefe para ganhar o "passe", entram e destroem um objeto central antes do tempo acabar.
- Quem conquista a praça fica protegido por 4 semanas; uma praça disputada por semana.
- Visual: **pixel art isométrico** (referência faroeste "General Store" e cenas de interior escuras que o dono mostrou).
- Combate/multiplayer ainda não existem. Futuro: servidor de jogo (Colyseus/PartyKit), não só Supabase Realtime.

## Como abrir (não precisa de servidor, dá duplo clique)
| Arquivo | O que mostra |
|---|---|
| `teste_personagem.html` | **O personagem com 8 direções**: WASD/setas, Shift corre, painel com todas as poses (andar, correr, parado), reflexo no chão |
| `tileset.html` | Amostra do tileset (chão, casas, árvore, poste, banco), com o personagem na mesma escala |
| `index.html` | Mapa isométrico de Tianguá jogável **com o personagem principal** (8 direções, Shift corre). Mapa na escala do tileset (losango 128×64 = 3 m, andar ≈ 100 px); zoom só inteiro (1×/2×/3×) |
| `pista.js` | As peças de asfalto em código (`PISTA.T`, `PISTA.tileFor`), usadas por `pista.html` e pelo mapa `index.html` (as ruas do mapa usam esse asfalto, mas desenhadas pixel a pixel a partir do eixo de cada via: `map.js` agora traz `roads` com os segmentos, e `PISTA.roadChunk` faz a borda reta, sem os degraus da grade de 3 m). Grama, praça e prédios ainda seguem a grade |
| `praca.html` | **Praça pequena** (inspirada na Praça do Relógio de Tianguá, desenho próprio; não foi traçada do print do Google): chão pixel a pixel (lajes, calçada, ruas com faixa e faixa de pedestre), espelho d'água quadrado com anéis animados e estátua de bronze sobre pedestal com quedas d'água (`statueSprite`), 4 árvores redondas em canteiros de tijolo (`treeSprite`, `planterSprite`), 4 bancos com encosto, 2 postes, prédios dos lados. Usa `isoBox` (caixa isométrica por pixel) para prédios e torre. Parâmetros: `?x=&y=&z=0|1|2`. Ainda não está no mapa |
| `poste.html` | Dois postes (iluminação e energia) na escala do personagem. Ainda não estão no mapa |
| `arvore_ia.html` | Árvore gerada no Gemini (`arvore_gemini1.jpg`), convertida por `convert_arvore.mjs` em `arvore1.png`. Origem/licença a confirmar. Ainda não está no mapa |
| `pista.html` | **Peças de asfalto que se encaixam** (4 asfaltos lisos, faixa tracejada ↘/↙, óleo, remendo, rachadura) montadas numa rua, com o personagem andando. Cenário claro, sem luz (o dono pediu para tirar a noite e a lanterna) |
| `casa.html` | **Casa em corte, só paredes** (peças: parede ↘/↙, com vão de porta, cortada baixa, pilar). 3 cômodos em 15×12 m; a planta é a lista `PLAN` no código. Colisão e personagem atrás das paredes já funcionam. Referência: a cozinha escura |


## Mapa (OpenStreetMap)
- `osm.json` → `build.mjs` → `map.js` (grade de tiles de 3 m: 0 terra, 1 rua, 3 prédio, 4 grama, 5 praça). Lugares: Praça do Eucalipto, Praça do Fiscal, Igreja Matriz, Praça Jacques Nunes, Praça São Francisco, Igreja N. Sra. Aparecida.
- Crédito obrigatório na tela: **© OpenStreetMap contributors** (ODbL). Overpass exige User-Agent próprio.
- Não usar print do Google Maps/satélite para traçar mapa.

## Personagem (homem de camiseta verde, barba, cabelo castanho)
Sem capa. A "cor do clã" precisa de um lugar no corpo (ainda não definido).

**Andar e correr:** vêm da folha `sheet7.gif` (8 quadros, pixel de 2×2), convertida por `convert7.mjs` → `sprites7.js` (`SPR7`: slots `walkN/NW/W/SW/S` e `runN/NW/W/SW/S`; NE/E/SE são o espelho).

**Parado (5 poses, todas com 55 de altura):** desenhadas/recortadas pelo dono e convertidas:
| Pose | Fonte |
|---|---|
| S | `cut_S.png` → `cutS.json` |
| N | `cut_N2.png` → `cutN.json` |
| E / W | `draw_E.png` → `drawE.json` (olha para a direita = E; W é o espelho) |
| SE / SW | `cut_SE.png` → `cutSE.json` → `cutSW.json` (olha para a direita = SE; SW é o espelho) |
| NW / NE | `draw_NW2.png` (desenho com o miolo vazado) → `nw2_filled.json` (+2 linhas de perna para ficar com 55) |

`make_idles.mjs` junta tudo e grava **`idles.js`** (`IDLES`). Rode `node make_idles.mjs` depois de mexer em qualquer fonte.

## Como converter uma pose nova (o que deu certo)
1. O dono manda um recorte com fundo xadrez (cinza 76/85/160) ou um desenho com contorno.
2. Descobrir o tamanho do pixel: `an14b.mjs` (copie e troque o nome do arquivo) varre tamanho/fase. **O pixel muda a cada recorte** (8,4 a 12,7 px). Se o resultado der metade do esperado, teste o dobro.
3. `conv_cut.mjs <png> <saida.json> <tamanho> <faseX> <faseY> <mapa.json>` amostra as células, junta tons parecidos (granulado) e troca por letras da paleta. Para desenhos que já usam a paleta certa: `conv_pal.mjs` (cor mais próxima) e `fill_hollow.mjs` (preenche miolo vazado).
4. **Cores do cenário não servem** (luz do banheiro deixa tudo avermelhado): mapear por *papel* (camisa→A, cabelo→B, pele→C, calça→D…) para a paleta da folha (`sprites7.js`, campo `pal`). Sapato = K (marrom) com contorno I.
5. Cuidado com imagens **suavizadas/borradas**: convertem mal. Preferir recorte limpo ou desenho.
6. Recortes de perfil e 3/4 olham para a **direita** (E/SE). Os slots W/SW da engine olham para a esquerda, então `make_idles.mjs` espelha.

## Tileset (`tileset.html`)
Losango **128×64** (lado de 3 m, igual ao mapa; personagem 55 px ≈ 1,75 m; parede ≈ 100 px). Paleta do personagem, contorno marrom-escuro (`#362826`), sem preto puro, sem degradê. Fraco ainda: telhado/parede iguais entre as casas, copa da árvore é uma bola só. Faltam: Igreja Matriz com torre do relógio, esquinas/curvas de rua, meio-fio, muros.

## Ferramentas
- `cdpshot.mjs <url> <saida.png> [seg] [largura] [altura]`: tira print com Edge headless (Windows, Edge instalado). **Sempre salvar com nome novo** (o Claude cacheia imagens por nome) e **conferir que não sobrou Edge headless aberto** (acumulados já travaram o PC).
- `pngdec.mjs`, `pngenc.mjs`, `jpgdec.mjs`, `gifdec.mjs`: leitura/escrita de imagens sem dependência pesada. `jpgdec`/`gifdec` precisam de `npm install` (jpeg-js, omggif).

## Preferências do dono (importante)
- Fala português, é experiente. Quer que o Claude **faça** (não mande instruções).
- Fidelidade pixel a pixel ao que ele desenha/escolhe; cores devem seguir a paleta do personagem.
- Quer **ver** antes de aplicar, em página para abrir com duplo clique.
- Não usar PowerShell para o dia a dia (preferir bash); nada de vibração/efeitos exagerados.

## Pendências / próximos passos
1. ~~Colocar o personagem no mapa~~ ✅ feito em 2026-11-01 (código do personagem em `personagem.js`: `PERS.create/step/draw`). Faltam: **cor do clã** (o dono ainda não disse onde no corpo) e decidir a **velocidade** (hoje ~1,7 m/s andando, igual ao teste, para o pé não deslizar; atravessar o centro demora).
2. **Cenário peça por peça, no estilo das referências, mas claro** (o dono prefere sem luz por enquanto): já feitos a pista (`pista.html`) e as paredes da casa (`casa.html`). Próximo: o que o dono escolher, por exemplo piso, portas, janelas e móveis da casa, ou cones e caixas na pista. Ainda nada disso está no mapa (`index.html`). Não copiar objetos das referências, só o estilo.
3. Tileset completo para o mapa de Tianguá (ver "Fraco ainda" acima); perguntar se o dono prefere gerar peças-chave (igreja, casa típica) na IA e converter.
4. Decidir **estilo** (faroeste × atual) e como preencher os quarteirões vazios do mapa (casas genéricas, mato ou vazio).
5. Marcar as praças como objetivos; depois segundo jogador (multiplayer).

## Atenção: origem das imagens
`sheet7.gif` (e as poses derivadas) vieram de material enviado pelo dono, de **origem/licença desconhecida**. Servem como teste. Para o jogo final, usar personagem próprio ou com licença comercial (a conversão é a mesma).


## Terreno novo (grama baixa + terra) — estado em 2026-11-06, para retomar de outro computador
**Onde abrir:** `chao.html` (Editor da cabana). Duplo clique, sem servidor. Paleta só com **Grama** e **Terra** (teclas 1 e 2) + árvores; mapa 24×24 começa limpo, personagem no centro. Salvo no navegador com a chave `cabana_mapa_v2` (os materiais antigos — grama, terra, floresta, lama, cascalho, madeira — estão escondidos da paleta, mas continuam no código; o mapa antigo foi ignorado).
- **Pintar:** clicar/arrastar. Pincel 1×1, 2×2 ou 3×3. **Shift + arrastar** = linha reta de células ao longo dos eixos da grade (as diagonais da tela). Botão direito apaga objeto. T = grade, E = esconde o painel.
- **Como o terreno funciona (`terreno_motor.js`, `terreno_dados.js`, pasta `terreno/`):** a terra fica numa camada de baixo (9 azulejos `terreno/terra_i_j.png`, escolhidos por posição mod 3, a textura repete a cada 3 células) e por cima vai só a grama (camada com transparência). A borda é **calculada no navegador** a partir dos vizinhos 5×5: terra ocupa a célula inteira, cantos arredondados por fora e por dentro (raio 0,46 de célula; 0,5 faz a trilha de 1 célula sumir), serrilhado fino (wobble .035), tufos de grama e faixa de sombra. Trilha de 1 célula, curva, ponta e ilha funcionam. Vizinho de outro material = borda reta.
- **Removido a pedido do dono:** caminho contínuo nas diagonais (N/S/E/W) e o recorte de grama sobre ele. Motivo: não vira tileset exportável (só células). Se o jogo precisar de PNGs fixos, a ideia é a "grade deslocada" com 6 desenhos (vazio, 1 canto, 2 cantos lado a lado, 2 em diagonal, 3 cantos, cheio) — não feito.
- **Exemplo pronto:** `chao.html?demot&x=12&y=13` (trilhas, ilhas, mancha). `teste_terreno.html` é a versão separada mais simples (só grama/terra).
- **Arte aprovada pelo dono:** `arte_terreno/` (bloco de terra 3×3 que encaixa, grama baixa 128×64, 9 azulejos de terra, comparações). Textura da terra aprovada = a "mais salpicada e uniforme", `teste_encaixe_blocos_2x2.png`.
- **Os scripts que geraram a arte (Node, na pasta temporária) se perderam;** os PNGs finais estão salvos. Método: ruído de valor periódico (rede em torno de 3 células), limiares por percentil (4/14/50 %), abertura morfológica para tirar fragmentos finos, 6 tons de `#745843` a `#9e7c57`.
- **Pendente:** grama baixa que emenda sem linha (mesmo método da terra); peças PNG fixas (grade deslocada); transição com os materiais antigos (hoje borda reta); o dono ainda não testou arrastar com o mouse no último ajuste.
- **Outros projetos salvos aqui por segurança:** `editor-pixel/` (editor de pixel art no estilo CorelDRAW, arquivo único). O fork `tracedraw-pixel` está no GitHub (repo privado `emersonszalmeida/tracedraw-pixel`, compila só pelo GitHub Actions).

## Decorações de chão — 2026-11-09
- 32 decorações em **pixel art feita por código** (grama alta ×4, flores ×8, pedras ×6, cogumelos ×10, folhas/galho/trevo ×4). Não são recortes do Gemini: a folha do Gemini serviu só de referência de desenho.
- Gerador: `gerar_decoracao.mjs` (`node gerar_decoracao.mjs`) → `decoracao/*.png` + `decoracao/_conferencia.png`. Paleta no topo do arquivo (`P`). Para mudar um desenho, edite o gerador e rode de novo.
- No `chao.html`: seção "Decorações" no painel; cada uma ocupa uma célula (centro), desenhada em 2× o pixel como o personagem e as árvores.
- Pendentes: pincel de espalhar (flores/grama alta aleatórias), recolorir árvores para a paleta nova, decorações sobre terra (hoje ficam bem só na grama).
- **Versão em uso (decoracao/)**: a folha do Gemini (`arte_terreno/decoracoes_gemini_ref.png`) convertida por `decoracao_do_gemini.mjs` (`node decoracao_do_gemini.mjs [fator=0.2] [cores=14]`): recorta, tira fundo/franja, reduz, trava paleta por item, pixel duro. Foi a que o dono preferiu.
- A versão desenhada por código ficou guardada em `decoracao_codigo/` (gerada por `gerar_decoracao.mjs`; ele grava em `decoracao/`, então copie para `decoracao_codigo/` antes de rodar se quiser preservar).
- Escala das decorações no editor: desenhadas em **1×** (metade do pixel do personagem/árvores, que usam 2×), `ESC` em `desenhaObj` do `chao.html`. Testei reduzir o fator de redução em vez disso, mas as imagens ficaram borradas; 1× mantém o detalhe e dá proporção natural com o personagem. Para mudar o tamanho geral: `ESC` em `desenhaObj`.
- Decorações são **livres no mapa**: guardadas como `{x, y, id, f:1}` com x,y fracionários (várias por célula), não bloqueiam o personagem; arrastar espalha (espaço mínimo 0,5 célula); botão direito apaga a mais próxima (raio 0,5). Árvores continuam uma por célula, e bloqueiam. Mapas antigos com decorações em célula inteira são recentralizados ao abrir.
- Decorações ocupam só os **pixels desenhados**: apagar = botão direito sobre um pixel visível (a de cima, com 1 px de tolerância); espalhar ao arrastar só coloca se os pixels não encostarem em outra decoração (clique simples sempre coloca). As imagens ficam embutidas em `decoracao_dados.js` (gerado por `decoracao_do_gemini.mjs`), pois o file:// bloqueia ler pixels de PNG solto. Depois de regerar as decorações, o `decoracao_dados.js` é refeito junto.
- Verdes das decorações: `esverdeia()` em `decoracao_do_gemini.mjs` mantém só o brilho e repinta tudo que é verde com a rampa do chão (#3f4e30 … #6c7f50 #7a8e5a #849766 … #98ab78). Para o verde ficar mais claro/escuro ou mais perto do chão, mexa em `RAMPA` e no divisor `110` (faixa de brilho).
- Grama média/baixa (`grama_media_1..3`, `grama_baixa_1..2`): derivadas dos tufos altos por `decoracao_do_gemini.mjs` (passo 3b: só a parte de baixo, corte irregular; fração de altura na lista). As altas continuam no painel para usos pontuais (ex.: beira de mata). As entradas `grama_media/baixa` do `gerar_decoracao.mjs` (feitas por código) ficaram sem uso.
- Correção (2026-11-09): "Grama média 3" apagada; as **baixas** agora são os tufos altos achatados na vertical (modo `'achata'` no passo 3b), não cortados, para as pontas não ficarem numa linha reta. Médias 1 e 2 continuam por corte.

## Árvores novas — 2026-11-09
- Folha do Gemini em `arte_terreno/arvores_gemini_ref.png` → `node arvores_do_gemini.mjs [multiplicador=1] [cores=22]` → `arvore/*.png`, `arvore/_conferencia.png` e `arvore_dados.js` (imagens embutidas + ponto de apoio do tronco `cx`/`by`).
- 5 árvores (Carvalho, Árvore torta, Pinheiro, Árvore fina, Árvore seca) entram em **Objetos**: uma por célula, bloqueiam, desenhadas em 2× (como as antigas). 10 itens (arbusto, arbusto com flores, samambaia, toco, tronco caído, e a 2ª versão de cada) entram em **Decorações**: posição livre, não bloqueiam, 1×.
- Verde ajustado à rampa do chão (`esverdeia`, igual às decorações). Tamanhos por item na lista `ITENS` (fator .45 árvores, .4 o resto); o multiplicador do script muda tudo de uma vez.
- Árvores antigas (arvore_v*.png, arvore_pl0.png) continuam no painel; apagar quando o dono decidir.
- Limpeza do cinza preso nas copas: só na Árvore torta e na Árvore fina (variável `LIMPA` em `arvores_do_gemini.mjs`: a = nenhuma, c = só cinza liso claro [padrão], b = também quase-cinza). O Carvalho e as outras peças não passam por essa limpeza extra (os tons claros da copa são folha).
- Árvores (5 grandes): 56 cores por peça (`CORES_ARVORE`, antes 22: o tronco ficava em degraus) e **contorno de 1 px** em tom escuro (42%) da cor do pixel vizinho. `CONTORNO=0 node arvores_do_gemini.mjs` desliga; o 0.42 está no passo do contorno. Arbustos/toco/tronco ainda sem contorno.
- Contorno das árvores trocado por **sobretom** (padrão `CONTORNO=tom`): o pixel de borda vira um tom mais escuro da própria cor (fator `SOBRETOM`=.76; embaixo/à direita um pouco mais escuro), sem aumentar a peça. `CONTORNO=fora` volta à linha escura externa de 1 px; `CONTORNO=0` desliga. Ex.: `SOBRETOM=0.65 node arvores_do_gemini.mjs` (mais forte).
- Sobretom corrigido: o tom escuro da borda é calculado direto da cor do pixel (não buscado na paleta), porque o verde escuro achava um marrom como "mais próximo" e aparecia ponto marrom na borda da copa.
- **Escala dos pixels**: o personagem (`PERS.draw`) e o chão são desenhados em 1× (1 px da imagem = 1 px do mundo). As árvores antigas (128 px) eram desenhadas em 2× (pixel dobrado). As 5 árvores novas agora são geradas com o dobro da resolução (fator .9) e desenhadas em **1×** (`esc:1` em `arvore_dados.js`, lido por `desenhaObj`): mesmo tamanho na tela, pixel igual ao do personagem. Sobretom suavizado para `SOBRETOM=.87`. As árvores antigas continuam em 2×.
- Com as árvores em 1× (2× a resolução) voltaram o cinza e os pontos marrons na copa. Correção em `arvores_do_gemini.mjs`: (1) franja cinza-clara de borda (`sat<34`, brilho>150) é descascada em 2 passadas antes da paleta; (2) no sobretom, pixel de borda cercado de verde (5x5: ≥5 verdes e mais que o dobro dos não-verdes) herda a média dos verdes vizinhos × fator, nunca marrom/cinza; no tronco usa a própria cor.
- Árvores sem sobretom/contorno por padrão (`CONTORNO=0`): o arbusto, sem borda alguma, encaixa melhor no chão. `CONTORNO=tom` volta o sobretom (código mantido). Novos tratamentos em `arvores_do_gemini.mjs`: (a) mancha verde pequena cercada de marrom (musgo do tronco da Árvore torta) vira marrom de tronco mantendo o brilho; (b) pixel claro sem cor no meio da folhagem vira verde-claro de folha.
- **Cores das árvores = cores do cenário**: em `arvores_do_gemini.mjs`, cada árvore é recolorida por casamento de histograma de brilho com o arbusto (verdes) e o toco/tronco (marrons): ordem de claro/escuro mantida, tons passam a ser os já aprovados. Os 12% mais claros do verde do arbusto são cortados (`CLARO_MAX`=.88) para a copa ficar mais escura que o chão. Cada árvore é casada sozinha (juntas, a Árvore torta de folha clara virava cor de chão). `CORES_DO_CENARIO=0` desliga. Se mudar a cor do arbusto/toco, as árvores acompanham ao regerar.
- Limpeza das bordas das árvores, conferida sobre fundo azul (`inspeciona.mjs` marcava pixels suspeitos): pixel não-verde cercado de verde vira folha ANTES do casamento de cores (senão ia para os marrons do toco = pontinhos marrons/laranja na copa); tocos marrons ≤14 px colados na folhagem saem; pontas de 1–3 px recoloridas/removidas. Ver passos "pixel que não é verde mas está cercado de verde" e "tocos marrons minúsculos" em `arvores_do_gemini.mjs`.

## Edição manual das árvores no editor-pixel — 2026-11-09
Fluxo: `node arvores_para_editar.mjs` → `Downloads/arvores_para_editar.png` (900x309, 15 peças, cada uma num quadro com 12 px de margem) → abrir no editor-pixel (`C:\Users\emerson.souza.DIAMANTES\editor-pixel\index.html`, botão "Abrir PNG"; seletor "Fundo: azul vivo" só para ver) → editar à mão → "Exportar PNG" (`desenho.png` em Downloads) → `node arvores_aplicar_edicoes.mjs <png exportado>`.
- Só as peças que mudaram viram `arvore_editadas/<nome>.png`; o gerador (`arvores_do_gemini.mjs`) passa a respeitá-las (não reprocessa) e recalcula o ponto de apoio. Peça editada fica "congelada": mudanças futuras no gerador (cor, escala) não a alcançam; para voltar ao automático, apague o `arvore_editadas/<nome>.png` e rode o gerador.
- Não usar "Novo…" nem "Tamanho da tela…" no editor (a folha precisa manter 900x309). Dá para desenhar até 12 px além da peça. Só cores opacas (alpha é arredondado para 0/255).
- Testado: folha sem mexer = nada muda; edição simulada (3x3 vermelho + 1 pixel na margem) voltou ao jogo; teste desfeito.

## O que o gerador aprendeu com a edição do dono — 2026-11-09 (1ª rodada, `desenho.png`)
Comparação folha original x exportada (pixel a pixel): 822 pixels removidos, 14 acrescentados, 2057 recoloridos, só em 5 árvores. **Arbustos, samambaias, tocos e troncos caídos: nenhuma mudança (aprovados como estavam). Copa/folhagem: nenhuma mudança (bordas e verdes aprovados).** Tudo foi na madeira:
1. **Borda de tronco/galho**: o dono tirou a franja clara de 1 px (pixel de borda mais claro que o interior; 29% dos pixels de borda de madeira) e deixou/refez o resto como um contorno marrom contínuo, nunca mais claro que o interior. Medido: desvio do brilho da borda caiu de ~.12 para ~.05 e o p90 de +.2 para ~+.02. → implementado em `arvores_do_gemini.mjs` (regras `FRANJA_MADEIRA`): tira o pixel de borda de madeira com ΔBrilho > +.12 (5x5) e > +.08 (3x3) [precisão 78%, pega ~51–59% do que ele tira] e escurece o que sobra se ΔBrilho > +.02 até (interior − .01). Resultado do gerador sozinho: percentis do brilho de borda quase iguais aos do dono.
2. **Tronco do pinheiro**: escurecido (RGB médio 108,93,69 → 106,80,63) = tronco na sombra da copa. Cores novas, escolhidas por ele. Não automatizado (só o pinheiro; carvalho/torta não foram escurecidos).
3. **Interior do tronco do carvalho** (~1100 px recoloridos, 89% com cores que já existiam na peça): ajuste fino de casca; não deu para extrair regra. É onde a mão dele mais agrega.
Limite honesto: uma regra de 1–2 variáveis explica ~70% (F1) das remoções; o resto é julgamento pixel a pixel. `FRANJA_MADEIRA=0` desliga; `EDIT_DIR=<pasta inexistente>` roda o gerador ignorando as peças editadas (para testar).
Próxima rodada: pedir para ele olhar/editar só madeira (copas e arbustos já passam); comparar de novo e refinar as regras.

## Tileset da cabana (peças modulares) — rodada 1, 2026-11-09
Estilo: cabana de toras escuras com telhado verde (referência do dono). Peças modulares + telhado que some com o personagem dentro.
- Folha do Gemini (rodada 1): `arte_casa/pecas_gemini_rodada1.png`. Veio com DOIS conjuntos (parede ↙, parede ↘, canto + 4 pisos); o dono mandou usar o **de baixo** (6 toras; o de cima tem canto com topo estranho). `SET=1 node casa_do_gemini.mjs` volta ao de cima.
- `node casa_do_gemini.mjs` → `arte_casa/pecas/*.png` + `arte_casa/pecas.json`. Escala folha→jogo = 128/largura do piso (0,561). Parede = 1 aresta do losango (64 px de largura, ~83 px de altura vertical); o pedaço sai do meio da parede do Gemini (a ponta com toras redondas fica de fora). Inclinação corrigida para 2:1 (`cisalha`). Canto: 2 camadas cortadas (25 linhas) para não passar 35 px acima da parede. Pisos: só a face de cima, esticada para 128×64.
- `casa_pecas.html?z=2`: sala de teste (3×2 células) com o personagem. Pontos de apoio: parede ↙ (`parede_sw`) base-esquerda no vértice esquerdo da célula (aresta NW); parede ↘ (`parede_se`) base-esquerda no vértice de cima (aresta NE); canto = meio da base no vértice.
- Pendências: pisos com emendas visíveis (as tábuas não continuam entre pisos; plano: gerar o piso por código com as cores do Gemini); telhado verde (rodada 2), porta/janela/varanda (rodada 3), mobília (rodada 4); levar as peças para o `chao.html` (paredes nas arestas das células, colisão, telhado que some).
- **Atualização (mesma data): parede e canto agora são MONTADOS A PARTIR DE UMA TORA SÓ** (ideia do dono). `node casa_do_gemini.mjs && node casa_piso.mjs && node casa_toras.mjs`. `casa_toras.mjs` desenha uma tora (64 px de comprimento, 12 de altura, periódica no comprimento, cores do Gemini) e empilha N=7 (+ tampa de 5 linhas); o degrau 2:1 é aplicado em pares de colunas, então dois pedaços lado a lado emendam sem fresta. Canto = camadas de discos de ponta de tora (16×12) em duas colunas, a da direita meia camada mais baixa, com o topo em "^". `N=8 node casa_toras.mjs` deixa a parede mais alta. Piso por código (`casa_piso.mjs`, tábuas contínuas). `parede_gemini.png` (cópia da parede do Gemini) fica em `arte_casa/pecas/` só como fonte de cores.
- Referência de alvo (cabana em corte com lareira de pedra, cama de retalhos, mesa com lampião, tapete, prateleira com mochilas, janela, porta de tábuas verticais): ver conversa de 2026-11-09. Plano: porta/janela/lareira/móveis como peças soltas do Gemini, coladas sobre a parede por código.
- **Edição à mão da cabana (2026-11-09):** `node casa_para_editar.mjs` → `Downloads/casa_para_editar.png` (520×223): módulos `tora` (64×12), `capa` (64×5), `canto_topo`, `canto_camada`, `canto_base` e `piso`, cada um dentro de uma moldura MAGENTA (só o interior vale; em volta vem o contexto: toras vizinhas, camadas repetidas, pisos vizinhos). Depois de exportar no editor-pixel: `node casa_aplicar_edicoes.mjs <png>` grava `arte_casa/editadas/<nome>.png` e remonta as peças (`casa_piso.mjs` e `casa_toras.mjs` respeitam os desenhos). O dono desenha a forma e o Claude dá as cores (recolorir pela rampa de brilho da cabana). Referência da montagem atual: `Downloads/casa_montagem_atual.png`.
- **Conceito do dono (desenho "desenho (1).png", 2026-11-09)** — substitui o canto grosso: tora FINA (cilindro de 9 px de altura, 64 de comprimento), parede = 8 toras + tampa de 5 = 77 px (a altura que ele marcou com as linhas azuis), colunas de DISCOS (ponta redonda das toras) nas pontas livres perto da câmera, e onde duas paredes se encontram não há poste (só se encostam). `casa_toras.mjs` foi reescrito para isso (a versão com canto do Gemini ficou em `casa_toras_v1_canto.mjs`). Peças: `parede_se`, `parede_sw`, `ponta_se`, `ponta_sw`, pisos. Módulos para desenhar (folha `casa_para_editar.mjs`): `tora` (64×9), `capa` (64×5), `disco` (6×9), `piso`.
- **Correção (mesma data): a tora é UMA peça só, o modelo é o do dono.** `casa_toras.mjs` agora lê o bastão que ele desenhou em `arte_casa/conceito_dono.png` (região x226–300, y132–180; papéis pelas cores: vermelho = contorno, (121,95,77) = corpo, (81,57,44) = faixa escura), só dá as cores da cabana e empilha 8 vezes (passo 9). A ponta redonda faz parte da tora (sem "disco" nem "ponta" separados, sem canto/poste). `parede_se` = a tora ↘ como ele desenhou; `parede_sw` = espelhada. Módulos da folha do editor: `tora` (69×41) e `piso`. Pontos de apoio em `arte_casa/pecas.json` (coluna 4 da última tora sobre a aresta do losango). Remonte com `node casa_piso.mjs && node casa_toras.mjs`.

## Casa no editor (chao.html) — 2026-11-09
O dono desistiu das toras desenhadas e NÃO quer textura de madeira: as peças do `casa.html` (parede alta, com porta, baixa, pilar, piso bege) foram levadas ao editor **sem mudar o visual**. As peças são geradas por `paredes.js` (cópia fiel do código do casa.html; `window.PAREDES`).
- Painel **Casa**: Parede alta, Parede com porta, Parede baixa, Piso, Tirar parede, Tirar piso. Clique perto da aresta da célula que quer (arraste para fazer uma fileira); colocar outro tipo na mesma aresta troca o tipo; botão direito apaga a parede mais perto. Piso e Tirar piso usam o pincel 1×1/2×2/3×3.
- Dados no mapa (`paraJson`): `paredes: [{a:'x'|'y', c, n, k:'high'|'door'|'low'}]` (a='x' corre em ↘ na linha y=c, do ponto x=n a n+1; a='y' corre em ↙ na linha x=c) e `pisos: ['cx,cy']`. **Pilares são automáticos**: em toda ponta e em todo encontro de paredes (não no meio de uma reta); alto se algum trecho que toca é alto.
- Colisão: retângulos finos (espessura 4/64 de célula) + raio do personagem 0,15; a porta deixa 0,5 de célula livre no meio. Tecla **C** mostra os retângulos em vermelho (junto com os das árvores).
- Ordem de desenho: a parede só cobre o personagem quando ele está atrás do plano dela (mesma regra do casa.html), misturada na lista com árvores.
- Testado headless: colocar/trocar/apagar parede por clique simulado, piso, andar contra parede alta, passar pela porta (x=11.5) e ser barrado fora dela.
- As peças de toras (`casa_toras.mjs`, `casa_para_editar.mjs` etc.) ficaram como experimento; não estão no editor.
- **Corte da sala (referência: vídeo "lightbulb (720p).mp4", jogo isométrico escuro; quadros extraídos com `node video_quadros.mjs <video> <pasta> [n] [larg] [alt] [inicio] [fim]`, Edge headless sem ffmpeg):** quando o personagem está numa sala, só as paredes e os pilares **da frente dessa sala** descem até a cintura (`CUT = 26` px ≈ 28% da parede, com a linha escura no topo) e a sala "se abre"; as outras salas e a parte de fora ficam inteiras; ao sair, voltam. Sala = células com piso ligadas sem parede na aresta (a PORTA separa; assim estando no corredor a sala ao lado continua fechada) — `salaDoPersonagem()` em chao.html. Batentes de porta também ficam baixos no corte. O "personagem translúcido atrás da parede" foi retirado.
- **Peças únicas dos cantos (2026-11-09):** o dono desenha, no editor-pixel, a peça de cada situação de vértice. `node cantos_para_editar.mjs` → `Downloads/cantos_para_editar.png` (11 situações: ponta_dir=L, ponta_esq=U, canto_LU, canto_RD, canto_LD, canto_RU, t_LRD, t_LRU, t_UDL, t_UDR, cruz; paredes altas de fundo, moldura magenta). Depois de exportar: `node cantos_aplicar_edicoes.mjs <png>` guarda só os pixels pintados diferentes da base em `cantos_editar/pecas/*.png` e gera `cantos_dados.js` (`CANTOS`, ax/ay = vértice na imagem 40×108). Em `chao.html`, `recalcParedes` calcula a situação de cada vértice (`CFG_CANTO`) e `itensCasa` desenha a peça (alta 92; cortada 26 e baixa 12 saem da alta: topo de 18 linhas + base, `cantoPeca`). Não há mais pilar nem face de ponta por código: só as paredes + as peças do dono. 1ª rodada (exportado_1.png): ponta_dir/esq 460 px, canto_LD/RU 283 px, canto_RD 24 px, demais 4–10 px (preenchimento do V da tampa), t_UDL sem mudança.

## Editor-pixel: pintura presa à imagem (2026-11-09)
- Traço/forma/balde feitos com o primeiro ponto sobre uma imagem importada recebem `pai = id da imagem`; mover a imagem (arrastar, setas, campos X/Y) leva a pintura; Alt+arrastar duplica imagem + pintura. Escalar/girar a imagem ainda NÃO leva a pintura.
- Dono refez a parede alta ↘ com largura de 1 tile (64 px + espessura), sem a moldura rosa: ao aplicar as folhas, detectar a peça pela caixa dos pixels não transparentes, não pela moldura magenta.

## Porta animada de madeira — 2026-11-17
- Folha do dono `arte_casa/exportado_2026-11-17/desenho19.png` (igual à desenho17/18, só a linha de baixo mudou: porta de madeira com almofadas em 5 quadros). `casa_pecas_extrai2.mjs` lê os quadros dela (posições achadas encaixando a parede de cada quadro na do desenho18: 100%). Regerar: `node casa_pecas_extrai2.mjs arte_casa/exportado_2026-11-16/desenho17.png`.
- Ver funcionando: `chao.html?novo&demoporta` (sala 3x3 com porta alta nas duas paredes ↙; não grava no mapa salvo). Só a porta ↙ alta (y_DA) é animada; a ↘ e a porta média ainda são fixas.
- **Porta animada nas duas paredes, 2026-11-17:** a madeira que o dono pintou é a do lado ILUMINADO (↘); ele desenhou na ↙ por engano. Em `casa_pecas_extrai2.mjs`: ↘ (x_DA_f1..5) = espelho com as cores dele (parede = x_DA do dono); ↙ (y_DA_f1..5) = o desenho dele com a madeira contra a luz (×1/1,14 = a diferença medida entre as paredes ↙/↘; contorno escuro igual). Ajuste: `LUZ_Y=0.85 node casa_pecas_extrai2.mjs arte_casa/exportado_2026-11-16/desenho17.png` (menor = mais escura); `LUZ_X` idem para a ↘. A animação vale para as duas (`quadroDaPorta(a, c, n)`); `?demoporta` tem porta nas 4 paredes.

## MUNDO (2026-11-19) — jogo de sobrevivência, fase 1
`mundo.html` é GERADO: `node faz_mundo.mjs` junta `chao.html` (motor da cabana: paredes, portas, colunas) com `mundo_bloco.js` (sobrevivência). Mexeu em chao.html ou no bloco? Rode o comando de novo. Não edite mundo.html à mão.
- Mapa 32x32 gerado por código (`geraBairro`, semente fixa): 2 ruas de terra em cruz, 8 casas, árvores, enfeites, 42 itens. Casa do jogador = casa de teste do dono (4x5 + quartinho) em (9,18).
- Vida/fome/sede (caem com o tempo; sede cai mais correndo; zerar fome ou sede tira vida), mochila de 8 espaços (pilha de 5), E pega, 1-8 ou clique usa, R recomeça ao morrer, "Novo jogo" apaga o save. Save no navegador (`mundo_v1`). `?rapido` = necessidades 8x mais rápidas (teste), `?novo` não carrega o save.
- Ícones dos itens (água, lata, maçã, pão, curativo) são grades de texto em `mundo_bloco.js` (ITENS); o dono refina depois.

## MUNDO — Cena 01 (2026-11-23): "O quarto nos fundos da oficina" (RPG urbano, estilo GTA)
Direção nova do dono: sem fome/sede; história = cidade baixa, protagonista endividado (aviso R$ 480), Tadeu oferece um corre com 3 abordagens. `mundo.html` agora = `chao.html` + `mundo_bloco.js` (HUD, mochila, save `mundo_v2`) + `mundo_cena.js` (a cena). Regerar: `node faz_mundo.mjs`. O bairro antigo (8 casas) ainda sai com `mundo.html?bairro`.
- Mapa 32x32: quarto 3x3 (x5..7,y10..12) + oficina 8x6 (x8..15,y10..15) + portão leste (x=16,y13) + rua lateral de terra (x18..19) + casas de fundo vazias.
- Móveis e NPCs são caixas isométricas pintadas por código (`caixaCanvas`, pixel a pixel, com contorno e grão) — ARTE PROVISÓRIA. Tadeu e capangas = boneco do jogador com a camiseta recolorida (`CAMISA`).
- Diálogo: `dlg(quem, texto, opções, fim)` / `dlgSeq(linhas, fim)`; E/Espaço/Enter avança, 1-9 escolhe. Interação: E perto de um objeto (`INTER`).
- Fluxo: bancada (chave de roda, curativo, R$ 37, caderno) → aviso → Tadeu → 3 caminhos (aceitar R$ 50 / negociar R$ 20 adiantado + R$ 30 / azedar R$ 40 / recusar → pode voltar e aceitar por R$ 40) → ponto do Seu Valdir (capangas da guilda cobram R$ 20, ou blefa com a chave de roda, ou nenhum se negociou) → entregar a caixa ao Tadeu → "Fim da Cena 01".
- Luz: multiplicação azulada de madrugada + lâmpada do quarto com mau contato; clareia ao passar do portão.
- Pendentes/ideias: sons (goteira, geladeira, rádio), janela com grade, mercadinho da Dona Neide (o mural já aponta), combate com a chave de roda.
- (2026-11-23, alinhado com a ficha do roteiro) O corre agora é ENTREGAR: o Tadeu dá a caixa lacrada ao aceitar (adiantamento de R$ 20 só se negociar) e o SEU VALDIR (NPC atrás da mesa, rua lateral) paga na entrega (R$ 50 / 30 / 40). Os capangas da guilda cobram R$ 20 no caminho (pagar, blefar com a chave de roda, ou nada se negociou). Pacto do aluguel: o aviso é da oficina + quarto, em nome do Tadeu; dono do galpão omisso (goteira).
- (2026-11-23) RELÓGIO 10:1: 1 min de jogo = 6 s reais (dia = 2h24). Começa terça 04h30; prazo = sexta 18h (`PRAZO`); o tempo para durante diálogos. `?tempo=60` acelera 60x (teste). HUD mostra dia e hora; a luz do mapa segue a hora (`luzDoDia`). Dormir no colchão (só entre 20h e 6h) pula até as 6h. Dívida `J.divida` (480): o Tadeu aceita repasses (R$ 50, 100 ou tudo); na sexta 18h, se sobrar, vira dívida com Tadeu +10% (`J.f.seco`: tom seco, sem adiantamento); se zerar, "quite". A oficina NÃO se perde (decisão do dono). Faltam: corres repetíveis (bateria, Dona Neide, zona industrial) e o mercadinho.
- (2026-11-23) MERCADINHO DA DONA NEIDE (casa x23..27, y15..20, porta oeste): aberto 6h–20h (fechado = mensagem; Neide some). Vende curativo R$ 18 (+30 vida) e analgésico R$ 10 (+15). CORRE DO FIADO (1 por dia, `J.f.neideDia`): cobrar R$ 60 do Seu Osmar (NPC na frente da casa mais ao sul): firme com a chave de roda = R$ 60 (Osmar "marcado"), firme sem chave = R$ 30, negociar = R$ 40; Neide paga R$ 50 / 25 / 35. Estado em `J.f.n` ('cobrar' → 'volta' → 'feito').
- (2026-11-23) CORRE DA BATERIA: Tadeu (menu "Pedir um serviço", 5h–20h, 1 por dia) manda buscar uma bateria usada com o SEU ZECA (ferro-velho no terreno a leste da rua lateral, x20..23,y10..13). Zeca: R$ 25, barganha R$ 15, ou de graça se você soltar a peça emperrada com a chave de roda (Zeca "amigo"). Tadeu paga R$ 55 (até 1h de jogo), R$ 45 (até 2h) ou R$ 35 (depois), −R$ 10 se o Tadeu estiver "seco". Estado em `J.f.b` ('buscar' → 'volta' → 'feito', `J.f.bDia`). O beco ao sul da oficina foi descartado: a casa ao sul esconde tudo atrás da parede alta (cuidado ao posicionar NPCs atrás de casas).
- (2026-11-23) DESMONTAR A CARCAÇA (só para quem soltou a peça emperrada, `J.f.zecaAmigo`): interagir com a carcaça no ferro-velho, com a chave de roda, 6h–20h, no máximo 2 etapas por dia (`J.f.cEt` 0..3, `cN`, `cDia`). Etapas: alternador (R$ 50), motor de partida (R$ 40), bomba d'água (R$ 25). Com cuidado = 1h de jogo, peça perfeita; na força = 20 min, peça danificada (vale metade, ícone enferrujado). A barra de trabalho avança o relógio (`trabalha`). SEM barulho que atraia a guilda (decisão do dono). O ZECA FICA COM 40% (carcaça é dele): o Tadeu desconta e separa a parte dele na venda. O Tadeu compra as peças no menu ("Vender as peças da carcaça"). Itens `peca_alt|part|bomba(_d)`.

## MUNDO — zona industrial e bicos (2026-11-23)
- `mundo_patio.js` (entra entre bloco e cena em `faz_mundo.mjs`): pátio ao sul (x 3..16, y 24..30) com muro baixo (`mid`), portão a leste (x=17) e fresta no muro norte (x 4..5) por um corredor estreito entre a casa e o muro ("dutos").
- Vigia em ronda em volta do bloco de paletes (cone 4,2 / 36°) + patota parada (olha oeste, leste, norte, leste a cada 2,8 s; cone 3,8 / 42°). O cone aparece no chão e é cortado por muro e paletes. Visto por 0,55 s = detectado: -20 de vida, jogado pra fora do portão, `f.visto` (cone +1 de alcance).
- Latas no chão chamam o vigia (`f.ruido`); a pilha de latas no canto NE é o distrator (`f.distrator`).
- Pagamento (Tadeu): R$ 120 limpo, R$ 100 com ruído/distrator, R$ 90 se visto. Disponível liberada na hora (sem janela de horário), depois de um corre feito; módulo só se pega à noite. Única.
- Bicos únicos: ajudante de feira da Neide (6h–10h, 2 h, R$ 25, depois de ler o mural), recado do Tadeu à Neide (R$ 20, envelope), dobradiça do Seu Valdir (R$ 20, chave de roda, só após a entrega), 3 achados (R$ 6 / 10 / 8).
- Corres agora únicos: Valdir, fiado do Osmar, bateria, zona industrial. Teste de alcançabilidade feito por busca em grade (anda 1,5 células/s): há caminho limpo pelo portão (24 s) e pelos dutos (27 s).

## Limpeza (2026-11-23)
Removidos protótipos antigos (conceito de clãs/Tianguá e experimentos): index.html (+map.js, osm.json, build.mjs), praca.html, poste.html/js, pista.html/js, tileset.html, teste_terreno.html, casa.html, exemplo_witchbrook.html e scripts de depuração avulsos. Tudo continua no histórico do git. Ficaram: chao.html (motor), mundo.html (jogo), teste_personagem.html e camadas.html (ferramentas do personagem), casa_pecas.html, arvore_ia.html.

## Deitar na cama (2026-11-30)
- Animação do Mixamo "Lying Down": animacao3d/mixamo/deitar.js. Folha: `node faz_deitar.mjs` (usa faz_sprites.mjs deitar; ajustes na constante DEIT) → animacao3d/sprites/deitar.png e mundo_mapa_deitar_folha.js.
- No jogo: mundo_mapa_deitar.js (apoio na cama: SENTA / DEITA / DEITA_ESPELHO). Ligado pelo faz_mundo_mapa.mjs. Menu da cama: Dormir, Deitar um pouco, Deixar pra lá.
- Precisa de three@0.150.1 só para converter um FBX novo (pintura/fbx_para_clip.mjs).

## Cama no tamanho real (2026-11-30)
- `node faz_cama.mjs` (solteiro, 2,1 x 1,0 m, medida escolhida pelo dono) ou `node faz_cama.mjs casal`; 1 bloco = 2,5 m; colchão a 17 px (~50 cm). Reprojeta a arte do dono face por face.
- A versão grande retocada à mão ficou em arte_casa/cama/cama_editada_grande.png; para retocar a atual, salve como cama_editada.png no mesmo tamanho de cama_jogo.png.
- Se trocar o tamanho, conferir os apoios SENTA / DEITA em mundo_mapa_deitar.js.

## Guarda-roupa (2026-11-30)
- `node faz_roupeiro.mjs` → arte_casa/guarda_roupa/ e mundo_mapa_roupeiro.js (1,6 x 0,7 x 2,2 m, sem adesivo; bola e roupas penduradas retiradas a pedido, ficou a mala em cima). Retoque à mão: salvar guarda_roupa_editado.png no mesmo tamanho.
- Móvel novo entra no FIM da lista de móveis (o layout salvo usa a ordem).

## Bancada da oficina e mesinha (2026-11-30)
- `node faz_bancada.mjs` → arte_casa/bancada/ e mundo_mapa_bancada.js (opção A escolhida, 2,0 x 0,8 x 0,9 m, com o rádio). Retoque: bancada_editada.png no mesmo tamanho.
- Quarto: cômoda de duas gavetas (no lugar da mesinha), com os itens da bancada antiga: mundo_mapa_comoda.js; retoque: comoda_editada.png no mesmo tamanho.

## Ordem personagem x móveis (2026-11-30)
- `ordemMoveis` em mundo_mapa_editor.js: corrige o personagem desenhado atrás do móvel encostado na parede. Varredura de 331 posições: 0 erros.

## Sombra do personagem (2026-11-30)
- Projetada do modelo 3D: `node faz_sombra.mjs` → mundo_mapa_sombra_dados.js (refazer se mudar animação ou boneco); mundo_mapa_sombra.js desenha (sol fora, lâmpadas à noite, curta de dia dentro). Forças em SOMBRA.AJUSTE.
- Ainda sem essa sombra: Tadeu e outros personagens, personagem deitado e carros.

## Geladeira (2026-11-30)
- `node faz_geladeira.mjs` → arte_casa/geladeira/ e mundo_mapa_geladeira.js (modelo A, um pouco suja, sem ferrugem; 0,75 x 0,7 x 1,8 m). Retoque: geladeira_editada.png no mesmo tamanho. Rasterizador compartilhado: arte_casa/pintor.mjs.

## Dentro de casa automático (2026-11-30)
- `calcDentro` (mundo_mapa_editor.js): dentro = fechado por paredes/portas/portões. Pintura manual no F2 prevalece (casa.dentroManual) até clicar em Automático.

## Caixas (2026-11-30)
- `node faz_caixas.mjs` → papelão (estilo A): mundo_mapa_pilha.js e mundo_mapa_caixa.js; retoque: arte_casa/caixas/<nome>_editada.png.
- `ordemEntreMoveis`: móveis encostados na mesma parede são ordenados pela posição no chão (corrigido em 2026-11-30, caixas).

## Banheiro (2026-11-30)
- `node faz_banheiro.mjs` → mundo_mapa_banheiro.js (chuveiro, pia, espelho sem luminária, armário, vaso, lixeira, tapete, toalha, piso). Retoque: arte_casa/banheiro/<peça>_editada.png.
- O editor (montaBanheiro) monta as peças sem posição salva no menor cômodo VAZIO e fechado (até 12 blocos); sem cômodo assim, ficam ocultas.

## Interações com o mouse (2026-11-30)
- mundo_mapa_clique.js: clique no móvel/personagem/item/carro/portão faz o que o E fazia (perto; longe avisa). Clique em outro lugar soca (luta.js chama CLIQUE.trata). E continua como atalho.
- A ordem móvel x móvel e móvel x personagem só vale no mesmo cômodo (paredeEntre); ajustaMuro aplica primeiro as paredes de trás e depois as da frente.

## Telhado (2026-11-30)
- mundo_mapa_telhado.js (gerado do formato da casa). Padrão: zinco (escolha do dono), sujo, sem ferrugem, oitão sem emenda e cantos alinhados; também barro; laje; sem. Escolha no F2 > Paredes e piso (casa.telhado). Some dentro de casa.


## Onde paramos (2026-11-30, fim do dia) — LER AO CONTINUAR EM CASA
- A casa oficial é o casa_layout.js (exportado pelo dono em 30/11 17:25; cópia intacta: casa_layout_oficial_2026-11-30.js). O campo "versao" manda: ao mudar, o navegador adota o arquivo e guarda o que tinha com o final _antes_<versao>.
  Para tornar oficial uma nova exportação: copiar sobre casa_layout.js e pôr uma "versao" nova.
- Nesse arquivo o BANHEIRO ainda não está montado e a geladeira está dentro do cômodo pequeno (x10, y10-11); os móveis voltaram às posições antigas (o dono usou "Restaurar padrão" sem querer).
  Colocar as peças: F2 > clicar no nome na lista (aparecem ao lado do personagem).
- Cuidado ao orientar: "Restaurar padrão" e "Casa original" apagam o arranjo do navegador; não mandar usar sem exportação antes.

## Carro no estilo do mundo (2026-12-01, aprovado: azul com pouca sujeira)
- Pintura em carros/estilo_carro.js, usada por gera_carro.html (parado; ?cor=vermelho para o da oficina) e gera_entrar.html (entrar, sair, dirigir; as de 8 direções pedem ?dirs=S,SE,E,NE,N,NW,W,SW).
- Gravar: salva_carro.mjs / salva_entrar.mjs; depois trocar só as linhas CARRO_B64 e CARRO_META de sprites_jogo.js (NÃO rodar faz_mundo.mjs: apagaria as edições feitas em casa em mundo.html).

## Casa oficial (2026-12-01)
- casa_layout.js = exportação do dono de 01/12 08:54, com "versao":"2026-12-01" (cópia intacta: casa_layout_oficial_2026-12-01.js). Substitui a de 30/11. Telhado de barro.
- A exportação não trazia piso do banheiro, tapete, toalha e lixeira; o jogo monta essas quatro sozinho no banheiro.

## Celular (2026-12-01)
- Animação do Mixamo (animacao3d/mixamo/celular.js) -> node faz_celular.mjs -> mundo_mapa_celular_folha.js (trechos pegar, ligar, conversa, guardar). Aparelho na mão: constante CEL no faz_sprites.mjs.
- Jogo: mundo_mapa_celular.js (botão CELULAR, aparelho em pixel art no meio da tela, contato Tadeu, ligar/desligar; andar ou Esc guardam). A ligação ainda não tem conversa nem efeito no jogo.
- A tag do script foi posta à mão no mundo_mapa.html e também no faz_mundo_mapa.mjs.
- Tela grande = arte do dono feita no Gemini (arte_casa/celular/gemini_mao_original.png) -> node faz_celular_mao.mjs (volta à grade real de 3,235 pontos por pixel e recorta mão + aparelho) -> mundo_mapa_celular_mao.js. Pendente se o dono quiser: aplicativo de Câmera / Minhas fotos (aparece na arte dele) e polegar animado.
- Fundo da tela do celular: o chão em volta do personagem em perspectiva, desfocado (desenhaChao e desenhaParedes em mundo_mapa_celular.js; chão, paredes, portas e portões; móveis, carros e personagens não aparecem).

## Abertura e 1ª missão (2026-12-01, roteiro do dono)
- Tudo em mundo_mapa_missao1.js: acorda na cama (Ter 4h30), aviso com 10 dias de atraso, peça do carro parado com o Seu Valdir (rua do portão, lá em cima), Guilda do Cano no meio do caminho (café das 7h às 8h). Missão única.
- Substitui por cima as funções antigas do corre no mundo_mapa.html (caixa de peças). Seu Zeca, Neide e Osmar não estão no mapa atual.
- A dívida é pano de fundo: o jogo não gira em torno do aluguel.
- Jogo novo: tela preta, a imagem vai clareando enquanto ele se levanta; a narração só aparece com ele já de pé (tempos em M1_ABRE).

## Faróis do carro (2026-12-01)
- mundo_mapa_farol.js (entra por cima de ambiente()): acendem sozinhos com ele dirigindo e escuro; facho em pixels que para nas paredes e portões e ilumina a face virada para o carro; lentes = os pixels creme do desenho do carro.
- Alcance, abertura e cor no FAROL, no começo do arquivo.

## Colisão do carro (2026-12-01)
- Corrigido em carro.js e carro_mapa.js: o giro só acontece se couber (afasta da parede), a conferência cobre o carro inteiro (PEGADA) e carro salvo em cima de parede sai sozinho.

## Trânsito (2026-12-01)
- mundo_mapa_transito.js: 10 carros em volta do personagem, mão direita, freiam, param para o pedestre e o carro do jogador, contornam quem está parado, farol à noite. Quantidade e distâncias no CFG.
- Desenhos: `node faz_transito.mjs` (carros/gera_transito.html + estilo_carro.js, modelos do pacote Quaternius) gera mundo_mapa_transito_folha.js. Cores e modelos na lista VARIANTES. A folha do carro do jogador não mudou (conferida pixel a pixel).
- Ainda não tem: moto, semáforo, preferencial, buzina, gente andando.

### Direção do trânsito (pedido do dono)
- Dirigem como o carro do jogador: 16 direções, um passo de cada vez, andam sempre para onde o desenho aponta (nada de deslizar); dão ré para contornar ou desfazer nó.

## Motorista que desce para brigar (2026-12-01)
- mundo_mapa_motorista.js. Só irrita se o jogador SOCAR o carro ou TENTAR ENTRAR (parar na frente não). Desce, grita (Mixamo "Yelling"), arma guarda e briga. E ao lado do carro vazio (gritando, brigando ou caído) = pegar o carro.
- O carro largado fica parado onde estava (J.f.carros) e o em uso é salvo em J.f.pele. Fugir longe = o motorista volta e segue. Apanhar = perde até R$ 10.
- Gerar desenhos: `node faz_transito.mjs`, depois `node faz_roubo.mjs` (carros_jogo/<nome>.js, carregados só quando precisa) e `node faz_grito.mjs`.

## Mapa na tela com rota (2026-12-01)
- mundo_mapa_minimapa.js: mapa pequeno no canto de baixo à direita, clique abre o grande. Rota pelas ruas (RUAS) até o destino da missão (MINIMAPA alvo: Valdir ou Tadeu), passando pelo portão.
- Mapa grande: roda ou + e - dão zoom, TUDO mostra a cidade inteira, EU volta ao personagem, arrastar move, clicar marca um destino (J.f.marca; vale mais que o da missão; LIMPAR, clicar na marca ou chegar lá tira).
- Valdir mudou para o ponto marcado pelo dono no mapa (mesa em x 29,4, y -47,5; ~240 m pela rua). A Guilda continua no começo do caminho. De carro o jogador passa por ela sem ser parado (a decidir).

## Colisão dos NPCs (2026-12-02, dono: "os npc ignoram colisão")
- luta.js (Guilda e motorista): andar, empurrão do soco e afastamento passam por `passa`/`contorna`; paredes, móveis, portões, árvores e carros barram, e eles beiram o obstáculo. Soco não atravessa parede (`paredeNoMeio`).
- O jogador não atravessa quem está lutando ou gritando (`LUTA.corpo`, no movimento do mundo_mapa.html; `LUTA.extras` = outras pessoas de pé). `CARROT.caixa` = caixa do carro com ou sem gente dentro.
- Trânsito trata quem briga na rua como pedestre. Não há busca de caminho de verdade: numa planta muito fechada o NPC pode não achar a porta. O amigo do carro (tecla F) continua sem colisão (não é usado no mapa).
