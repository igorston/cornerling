// Junta as licenças das bibliotecas que podem ir dentro do HTML: node scripts/third-party.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages;
const list = Object.entries(lock).filter(([path, p]) => path && !p.dev && !p.devOptional && existsSync(path)).sort(([a], [b]) => a.localeCompare(b));
const parts = list.map(([path, p]) => {
  const file = readdirSync(path).find((f) => /^(licen[cs]e|copying)/i.test(f));
  const text = file ? readFileSync(join(path, file), 'utf8').trim() : 'O pacote não traz o texto da licença; vale a indicada acima.';
  return `## ${path.split('node_modules/').pop()} ${p.version}\n\nLicença: ${p.license ?? 'ver texto'}\n\n\`\`\`text\n${text}\n\`\`\`\n`;
});
writeFileSync('THIRD-PARTY.md', `# Bibliotecas de terceiros

> Gerado por \`node scripts/third-party.mjs\`.

O Cornerling inclui código destas bibliotecas, cada uma com a própria licença. A paleta de cores é a [Sweetie 16](https://lospec.com/palette-list/sweetie-16), de GrafxKid.

${parts.join('\n')}`);
console.log(`${list.length} bibliotecas:`, list.map(([p, v]) => `${p.split('node_modules/').pop()} (${v.license})`).join(', '));
