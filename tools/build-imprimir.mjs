// Genera tools/imprimir-sectores.html a partir de tools/imprimir-template.html, incrustando
// el contenido de public/data/subzonas.geojson y sectores.geojson. Correr de nuevo
// (`node tools/build-imprimir.mjs`) si esos polígonos cambian.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(root, '..');

const template = readFileSync(join(root, 'imprimir-template.html'), 'utf8');
const subzonas = readFileSync(join(projectRoot, 'public/data/subzonas.geojson'), 'utf8');
const sectores = readFileSync(join(projectRoot, 'public/data/sectores.geojson'), 'utf8');

const output = template
  .replace('__SUBZONAS_JSON__', subzonas.trim())
  .replace('__SECTORES_JSON__', sectores.trim());

writeFileSync(join(root, 'imprimir-sectores.html'), output);
console.log('tools/imprimir-sectores.html generado.');
