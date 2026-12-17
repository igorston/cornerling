// Copia o resultado para um arquivo único e confere que ele não depende de nada de fora.
import { copyFileSync, readdirSync, readFileSync } from 'node:fs';
const extra = readdirSync('dist').filter((f) => !['index.html', 'WorkCompanion.html'].includes(f));
const html = readFileSync('dist/index.html', 'utf8');
if (extra.length || /<(script|link|img)[^>]+(src|href)="(?!data:)/.test(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, (s) => s.slice(0, s.indexOf('>') + 1)))) {
  console.error('O HTML final depende de arquivos externos:', extra);
  process.exit(1);
}
copyFileSync('dist/index.html', 'WorkCompanion.html');
console.log(`WorkCompanion.html pronto (${Math.round(html.length / 1024)} kB)`);
