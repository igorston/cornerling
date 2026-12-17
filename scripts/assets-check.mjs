// Confere os PNGs de assets/ contra art-kit/prompts.json. Sai com erro se houver imagem inválida (faltar não é erro).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const list = JSON.parse(readFileSync('art-kit/prompts.json', 'utf8'));
const missing = [], bad = [], warn = [];
for (const a of list) {
  const f = `assets/${a.name}.png`;
  if (!existsSync(f)) { missing.push(a.name); continue; }
  const b = readFileSync(f);
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47) { bad.push(`${a.name}: não é PNG`); continue; }
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), alpha = b[25] === 4 || b[25] === 6 || b.includes('tRNS');
  if (Math.abs(w / h - a.width / a.height) > 0.03 * (a.width / a.height)) bad.push(`${a.name}: proporção errada, ${w}x${h}; esperado ${a.width}x${a.height}`);
  else if (w < a.width) bad.push(`${a.name}: pequena demais, ${w}x${h}; esperado ${a.width}x${a.height}`);
  else if (w !== a.width) warn.push(`${a.name}: ${w}x${h} será reduzida na marra; passe pelo generate.py --finish para ficar nítida`);
  if (a.background !== 'opaque' && !alpha) bad.push(`${a.name}: sem transparência`);
}
const names = new Set(list.map((a) => `${a.name}.png`));
for (const f of readdirSync('assets', { recursive: true }).map((x) => x.replaceAll('\\', '/'))) {
  if (/\.(png|webp|jpe?g)$/i.test(f) && !names.has(f)) bad.push(`${f}: não existe na lista (nome ou formato errado?)`);
}
console.log(`Prontas: ${list.length - missing.length}/${list.length}`);
if (process.argv.includes('--lista')) missing.forEach((m) => console.log('  falta', m));
else if (missing.length) console.log('Use "npm run assets:check -- --lista" para ver as que faltam (o jogo usa o desenho por código).');
warn.forEach((m) => console.log('AVISO', m));
bad.forEach((m) => console.log('ERRO ', m));
process.exit(bad.length ? 1 : 0);
