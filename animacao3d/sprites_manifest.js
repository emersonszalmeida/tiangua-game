// GERADO por pintura/sprites_salva.mjs. Cada folha: colunas = quadros, linhas = direções (na ordem de "dirs"); cada animação tem a própria célula (cell) e âncora (anchor = ponto do chão sob o personagem, dentro da célula).
const SPRITES = {
 "dirs": [
  "S",
  "SE",
  "E",
  "NE",
  "N",
  "NW",
  "W",
  "SW"
 ],
 "anims": {
  "parado": {
   "frames": 24,
   "ms": [
    337,
    337,
    338,
    337,
    338,
    337,
    338,
    337,
    337,
    338,
    337,
    338,
    337,
    338,
    337,
    337,
    338,
    337,
    338,
    338,
    337,
    337,
    338,
    337
   ],
   "loop": true,
   "cell": [
    28,
    64
   ],
   "anchor": [
    14,
    60.06888370749728
   ],
   "arquivo": "sprites/parado.png"
  },
  "andar": {
   "frames": 8,
   "ms": [
    129,
    129,
    129,
    129,
    129,
    129,
    129,
    129
   ],
   "loop": true,
   "cell": [
    40,
    67
   ],
   "anchor": [
    20,
    62.06888370749728
   ],
   "arquivo": "sprites/andar.png"
  },
  "correr": {
   "frames": 8,
   "ms": [
    88,
    88,
    87,
    88,
    88,
    87,
    88,
    88
   ],
   "loop": true,
   "cell": [
    54,
    69
   ],
   "anchor": [
    27,
    64.06888370749728
   ],
   "arquivo": "sprites/correr.png"
  },
  "luta": {
   "frames": 6,
   "ms": [
    178,
    178,
    178,
    178,
    178,
    178
   ],
   "loop": true,
   "cell": [
    46,
    67
   ],
   "anchor": [
    23,
    61.06888370749728
   ],
   "arquivo": "sprites/luta.png"
  },
  "jab": {
   "frames": 14,
   "ms": [
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140,
    140
   ],
   "loop": true,
   "cell": [
    64,
    69
   ],
   "anchor": [
    32,
    62.06888370749728
   ],
   "arquivo": "sprites/jab.png"
  },
  "dano": {
   "frames": 10,
   "ms": [
    100,
    100,
    100,
    100,
    100,
    100,
    100,
    100,
    100,
    1500
   ],
   "loop": false,
   "cell": [
    50,
    67
   ],
   "anchor": [
    25,
    62.06888370749728
   ],
   "arquivo": "sprites/dano.png"
  },
  "morrer": {
   "frames": 14,
   "ms": [
    183,
    267,
    313,
    346,
    373,
    396,
    417,
    435,
    452,
    467,
    481,
    495,
    507,
    1500
   ],
   "loop": false,
   "cell": [
    82,
    77
   ],
   "anchor": [
    41,
    62.06888370749728
   ],
   "arquivo": "sprites/morrer.png"
  }
 }
};
