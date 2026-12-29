// Todas as poses, em todas as idades, lado a lado, para achar peças desalinhadas:
// npm run build && node scripts/poses.mjs saida.png [normal|fire|ice|earth|thunder|capybara] [chapéu] [-1 para virado à esquerda]
// A variação diz a espécie: `capybara` mostra a capivara, e `dog:caramel`, um cachorro. AGE=baby mostra só uma idade.
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [out, who = 'normal', hat = '', facing = '1'] = process.argv.slice(2);
const ALL = ['idle', 'walk', 'run', 'sit', 'look', 'lie', 'sleep', 'eat', 'drink', 'glide', 'smoke', 'hop', 'breathe', 'inhale', 'spit', 'stretch', 'lick', 'refuse', 'angry', 'sulk', 'sulk:espia', 'belly', 'pant', 'yawn', 'beg', 'bored', 'bow', 'proud', 'gaze', 'gather', 'summon', 'hide', 'fan', 'taste', 'wallow', 'shake', 'scratch', 'sneeze', 'dig', 'tidy', 'held', 'read', 'shiver', 'shift', 'around', 'doze', 'preen', 'wiggle', 'tap', 'wave', 'nuzzle', 'roll', 'arch', 'startle', 'chase', 'gulp', 'front', 'back', 'wipe', 'walk:front', 'walk:back'];
// ONLY=sit,eat restringe as poses; BIG=1 mostra cada quadro maior.
// Em `drink` (e em `eat`, para quem come do chão), um risco vermelho marca onde a boca precisa chegar,
// no mesmo lugar em que a cena o põe: na água logo à frente, a `stretch` dele.
const POSES = process.env.ONLY ? ALL.filter((x) => process.env.ONLY.split(',').includes(x)) : ALL, big = !!process.env.BIG;
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const p = await b.newPage({ viewport: { width: 900, height: 620 } });
const [pet, element] = who.includes(':') ? who.split(':') : [who === 'capybara' ? 'capybara' : 'dragon', who];
await p.goto(`${pathToFileURL(resolve('Cornerling.html')).href}?debug=1&pet=${pet}`);
await p.waitForFunction(() => window.__pet);
const shots = [];
for (const stage of (process.env.AGE ?? 'baby,teen,adult').split(',')) for (const pose of POSES) {
  await p.evaluate(([stage, pose, element, hat, facing]) => {
    const q = window.__pet, s = window.__scene, [name, peek] = pose.split(':');
    q.update = () => {};
    Object.assign(q, { x: 105, y: 0, pose: name, wait: 0, way: peek === 'back' ? 1 : peek === 'front' ? -1 : 0, facing: Number(facing), act: 'rest', worn: hat ? { hat, neck: 'scarf', eyes: 'glasses' } : {} });
    q.life = { ...q.life, stage, element, size: 1 };
    const aim = name === 'drink' ? { x: q.x + q.facing * q.stretch, y: 1 - q.z } : name === 'eat' && !q.sp.holds ? { x: q.x + q.facing * (q.reach - 5), y: -6 - q.z } : null;
    s.bite = () => aim;
    if (!window.__mark) { window.__mark = new s.water.constructor(); s.world.addChild(window.__mark); }
    window.__mark.clear();
    if (aim) window.__mark.rect(aim.x, aim.y - 3, 1, 3).fill({ color: 0xff0000 });
    s.hour = 12;
    window.__sky('clear');
    // O tempo da pose define se ele está espiando por cima do ombro.
    s.rig.t = peek ? 3.9 : 0.5;
  }, [stage, pose, element, hat, facing]);
  await p.waitForTimeout(380);
  const box = await p.locator('.stage').boundingBox();
  shots.push({ label: `${stage} ${pose}`, png: (await p.screenshot({ clip: { x: box.x + box.width * 0.5 - 190, y: box.y + 40, width: 380, height: box.height - 40 } })).toString('base64') });
}
const cols = big ? 5 : 14, size = big ? 380 : 140;
await p.setViewportSize({ width: cols * (size + 2), height: 600 });
await p.setContent(`<body style="margin:0;background:#222;color:#fff;font:11px sans-serif;display:grid;grid-template-columns:repeat(${cols},${size}px);gap:2px">${shots.map((s) => `<div>${s.label}<br><img width=${size} src="data:image/png;base64,${s.png}"></div>`).join('')}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
