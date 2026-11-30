// Embute a tela de animação no editor-pixel/index.html (e copia para ~/editor-pixel/index.html). Pode rodar de novo sempre que mudar algo em animacao/.
// Uso (na pasta tiangua-game): node animacao/embute.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const ler = f => fs.readFileSync(path.join('animacao', f), 'utf8').replace(/\r\n/g, '\n').trimEnd();
const ALVO = 'editor-pixel/index.html', ESPELHO = path.join(os.homedir(), 'editor-pixel', 'index.html');
let h = fs.readFileSync(ALVO, 'utf8');
function bloco(ini, fim, conteudo, ancora, antes = true) {
  const b = (ini + '\n' + conteudo + '\n' + fim).replace(/\n/g, h.includes('\r\n') ? '\r\n' : '\n');
  for (let a, z; (a = h.indexOf(ini)) >= 0 && (z = h.indexOf(fim, a)) > a;) h = h.slice(0, a) + h.slice(z + fim.length).replace(/^\r?\n/, '');   // tira TODOS os blocos antigos e insere um só
  const i = h.indexOf(ancora); if (i < 0) throw new Error('âncora não achada: ' + ancora.slice(0, 40));
  h = antes ? h.slice(0, i) + b + '\n' + h.slice(i) : h.slice(0, i + ancora.length) + '\n' + b + h.slice(i + ancora.length);
}
bloco('/*ANIM-CSS-INI*/', '/*ANIM-CSS-FIM*/', ler('anim.css'), '</style></head>');
bloco('<!--ANIM-HTML-INI-->', '<!--ANIM-HTML-FIM-->', ler('anim.html'), '<script>');   // o editor tem um único <script>
const rig = fs.readFileSync('animacao/rig_manequim_SW.json', 'utf8').trim();
const rigBase = fs.readFileSync('animacao/rig_base_S.json', 'utf8').trim();
const js = [ler('anim_nucleo.js'), ler('anim_presets.js'), 'const RIG_PADRAO = ' + rig + ';', 'const RIG_BASE_S = ' + rigBase + ';', ler('anim_ui.js')].join('\n');
bloco('/*ANIM-JS-INI*/', '/*ANIM-JS-FIM*/', js, '</script></body></html>');
if (!h.includes('id="bAnim"')) h = h.replace('<button id="bPngC">Exportar só a camada</button>', m => m + '<button id="bAnim" title="Animação por ossos (esqueleto)">🎞 Animação</button>');
fs.writeFileSync(ALVO, h); fs.mkdirSync(path.dirname(ESPELHO), { recursive: true }); fs.copyFileSync(ALVO, ESPELHO);
console.log('ok', (h.length / 1024).toFixed(0) + ' KB', fs.readFileSync(ESPELHO).equals(fs.readFileSync(ALVO)) ? '(cópias iguais)' : 'COPIAS DIFERENTES');
