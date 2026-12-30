// O movimento é fluido, constante, coerente e plausível? Mede no jogo montado, passo a passo, sem depender do relógio.
// npm run build && node scripts/motion.mjs
// - patas: quanto a pata de apoio escorrega no chão, em relação à velocidade do corpo (0% = apoio perfeito)
// - tranco: maior mudança de velocidade de um quadro para o outro, em px/s
// - peças: maior salto de uma parte do corpo entre dois quadros, em px, trocando de pose
import { chromium } from '@playwright/test'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' }), url = pathToFileURL(resolve(process.env.APP_FILE ?? 'Cornerling.html')).href;
const bad = [];
async function audit(sp) {
  const page = await b.newPage({ viewport: { width: 457, height: 420 } });
  await page.goto(`${url}?debug=1&pet=${sp}`); await page.waitForFunction(() => window.__pet);
  const out = await page.evaluate(() => {
    const p = window.__pet, s = window.__scene, dt = 1 / 20, r = s.rig, DAY = 864e5, res = [];
    s.app.render = () => {}; p.traveler = true; s.hour = p.hour = 12; window.__sky('clear');
    const legs = Object.keys(r.spots).filter((k) => k.startsWith('leg')), k = { baby: 1, teen: 1.18, adult: 1.42 };
    // O ritmo de quadros que o jogo usa em cada caso.
    const sp = window.__bal?.speed ?? { walk: 14, run: 42 }, at = (pose) => { p.pose = pose; return window.__fps ? 1 / window.__fps() : dt; };
    const calm = () => { p.needs = { food: 85, water: 85, energy: 85, fun: 85 }; p.coinWait = 9e9; p.sinceCare = 0; p.fx.length = p.events.length = 0; p.must = []; p.queue = null; };
    const clean = () => { calm(); p.ball = p.mouse = p.meat = p.bug = p.bolt = p.jet = p.weather = p.cloud = null; p.sway = p.drift = p.rainbowT = 0; s.bits = s.bits.filter((q) => (q.s.destroy(), false)); p.drops = []; p.visitors = []; p.y = p.v = p.vy = 0; if (p.z !== undefined) p.z = p.tz = 14; };
    // Posição da pata no mundo: quadril mais a perna, girada.
    const foot = (n, L) => { const q = r.spots[n], f = Math.sign(r.root.scale.x) || 1; return { x: (q.x - Math.sin(q.rotation) * L) * f, y: q.y + Math.cos(q.rotation) * L }; };
    for (const stage of ['baby', 'teen', 'adult']) {
      p.life.stage = stage; p.life.size = 1; p.life.bornAt = p.now - { baby: 0.5, teen: 3, adult: 9 }[stage] * DAY;
      const row = { stage };
      for (const [pose, speed] of [['walk', sp.walk], ['run', sp.run]]) {
        clean(); p.x = 30; p.facing = 1; p.begin('rest'); p.wait = 999;
        const L = r.kit ? r.kit.leg(stage) * r.kit.grow[stage] : 8 * k[stage]; for (let i = 0; i < 90; i++) s.update(dt);
        // Espera o que sobrou do dia anterior, como o barquinho voltando: com ele, o ritmo dobra e cada passo vira meio pixel.
        for (let i = 0; i < 400 && s.lively; i++) s.update(dt);
        const dt2 = at(pose); let across = 0, slip = 0, road = 0, last = null, steps = [], lx = null;
        // Vai e volta andando de verdade, com `go`, e ouve cada pata de apoio.
        const up = p.update; let to = 135;
        for (let i = 0; i < 24 / dt2; i++) {
          p.pose = pose; const x0 = p.x, z0 = p.z ?? 0, f0 = p.facing;
          if (p.go(to, speed, dt2)) { to = to === 135 ? 30 : 135; p.tz = to === 135 ? 34 : 6; }
          s.update(dt2);
          const feet = legs.map((n) => foot(n, L)), v = (p.x - x0) / dt2, rx = Math.round(p.x);
          if (last && f0 === p.facing && last.f === p.facing && Math.abs(v) > speed * 0.8) {
            // A de apoio é a que anda para trás em relação ao corpo.
            const total = Math.sign(v) * Math.hypot(v, ((p.z ?? 0) - z0) / dt2), g = feet.map((q, j) => (q.x - last.feet[j].x) / dt2), back = Math.min(...g.map((u) => Math.abs(total + u)));
            slip += back * dt2; road += Math.abs(v) * dt2;
            if (lx !== null) steps.push(Math.abs(rx - lx));
          }
          across += Math.abs((p.z ?? 0) - z0); last = { feet, f: p.facing }; lx = rx;
        }
        p.update = up;
        const n = {}; for (const q of steps) n[q] = (n[q] ?? 0) + 1;
        (row.n ??= {})[pose] = { slip: slip / road, odd: pose === 'walk' ? 1 - Math.max(...Object.values(n)) / steps.length : 0 };
        row[pose] = `escorrega ${((slip / road) * 100).toFixed(0)}%, passos de ${Object.entries(n).map(([a, c]) => `${a}px ${((c / steps.length) * 100).toFixed(0)}%`).join(' ')}`;
      }
      // Para o fundo e de volta: a pata de apoio também fica parada, agora na altura da tela.
      {
        clean(); p.x = 100; p.begin('rest'); p.wait = 999; p.tz = 38; const d = at('walk'); let slip = 0, road = 0, last = null, turned = 0, n = 0;
        for (let i = 0; i < 12 / d; i++) {
          p.pose = 'walk'; const z0 = p.z;
          if (p.go(100, sp.walk, d)) p.tz = p.tz > 20 ? 2 : 38;
          s.update(d); n++; if (r.back) turned++;
          const y = legs.map((q) => r.now[q][1] - p.z), v = Math.abs(p.z - z0) / d;
          if (last && r.back && r.poseT > 0.5 && v > sp.walk * 0.8) { slip += Math.min(...y.map((q, j) => Math.abs(q - last[j]))); road += Math.abs(p.z - z0); }
          last = y;
        }
        row.n.fundo = { slip: slip / road, turned: turned / n };
        row.fundo = `escorrega ${((slip / road) * 100).toFixed(0)}%, virado ${((turned / n) * 100).toFixed(0)}% do tempo`;
      }
      // Um dia comum, em ritmo de quadro: trancos do corpo e saltos das peças.
      clean(); p.furnish(['swing', 'fountain', 'rug', 'boat', 'toadstool']); p.begin('rest'); let v0 = 0, x0 = p.x, y0 = p.y, vy0 = 0; const jerk = {}, vert = {}, parts = {}; let prev = null, act0 = p.act;
      for (let i = 0; i < 20 * 60 * 25; i++) {
        if (i % 400 === 0) { calm(); p.needs.fun = i % 1200 ? 85 : 20; if (i % 2000 === 0) p.needs.food = 20; if (i % 2800 === 0) p.needs.water = 20; if (i % 1600 === 800) p.sceneWait = 0; }
        const act = p.act; p.update(dt); s.update(dt); p.fx.length = p.events.length = 0;
        const v = (p.x - x0) / dt, vy = (p.y - y0) / dt, key = act === p.act ? act : `${act}→${p.act}`;
        if (p.y === 0 && y0 === 0 && p.act !== 'farewell') jerk[key] = Math.max(jerk[key] ?? 0, Math.abs(v - v0));
        if (p.y > 0 || y0 > 0) vert[key] = Math.max(vert[key] ?? 0, Math.abs(vy - vy0));
        const now = Object.fromEntries(Object.entries(r.now).map(([n, q]) => [n, [...q]]));
        if (prev && !r.back) for (const [n, q] of Object.entries(now)) { const d = Math.hypot(q[0] - prev[n][0], q[1] - prev[n][1]); const kk = `${n} ${key}`; if (d > (parts[kk] ?? 0)) parts[kk] = d; }
        prev = r.back ? null : now; v0 = v; vy0 = vy; x0 = p.x; y0 = p.y;
      }
      const top = (o, n) => Object.entries(o).sort((a, c) => c[1] - a[1]).slice(0, n).map(([a, c]) => `${a} ${c.toFixed(1)}`).join(', ');
      row.n.jerk = Math.max(...Object.values(jerk)); row.n.vert = Math.max(0, ...Object.values(vert)); row.tranco = top(jerk, 6); row.vertical = top(vert, 4); row.pecas = top(parts, 6); res.push(row);
    }
    // Visitas: a velocidade combina com a pose?
    p.life.stage = 'baby'; clean(); p.album = [{ name: 'A', element: Object.keys(p.sp.variants)[0], temper: 'calm', sex: null, gen: 1, bornAt: 0, leftAt: 1 }]; p.visitors = []; p.hour = 12; calm(); p.begin('sit');
    for (let i = 0; i < 1e6 && !p.visitors.length; i++) { calm(); p.egg = p.focus = null; p.life.bornAt = p.now - DAY / 2; p.update(0.5); }
    const v = p.visitors[0]; let max = 0, jump = 0, u0 = 0, pose = ''; if (v) { let x = v.x; u0 = null; for (let i = 0; i < 20 * 20; i++) { calm(); p.update(dt); const u = (v.x - x) / dt; if (Math.abs(u) > max) { max = Math.abs(u); pose = v.pose; } if (u0 !== null) jump = Math.max(jump, Math.abs(u - u0)); u0 = u; x = v.x; } }
    // A visita também anda para o fundo, de costas, com a pata de apoio parada.
    let deep = 'não chegou', gs = 1, gt = 0;
    if (v) {
      // Sempre a mesma situação: a visita já no quintal, em um dia claro, e ele ao lado. O resto do dia simulado não importa.
      clean(); p.focus = null; p.egg = null; p.hour = 12; p.visitors = [v];
      Object.assign(v, { near: true, there: true, y: 0, v: 0, x: 130, z: 14, task: null, path: null, way: 0, suitor: undefined });
      const g = s.guests[0], d = 1 / 15; let slip = 0, road = 0, last = null, turned = 0, n = 0;
      v.left = 200; v.plan = ['chat', 'chat', 'chat'];
      // Fora da lagoa, onde o dia pode ter terminado.
      p.x = 230; p.y = 0; p.begin('host'); p.yard = [];
      for (let i = 0; i < 12 / d; i++) {
        if (!v.task || v.there) { v.task = { x: v.x, z: v.z > 20 ? 3 : 37 }; v.path = null; v.there = false; }
        // Se ele se distrai, a visita para de propósito: aqui interessa só o andar dela.
        if (p.act !== 'host') { p.begin('host'); v.task ??= { x: v.x, z: v.z > 20 ? 3 : 37 }; }
        v.left = 200;
        calm(); p.t = 1; const z0 = v.z, x0 = p.x; p.update(d); p.x = x0; s.update(d); n++; if (g.back) turned++;
        const y = Object.keys(g.spots).filter((q) => q.startsWith('leg')).map((q) => g.now[q][1] * v.life.size - v.z), road1 = Math.abs(v.z - z0);
        if (last && g.back && g.poseT > 0.5 && road1 / d > sp.walk * 0.8) { slip += Math.min(...y.map((q, j) => Math.abs(q - last[j]))); road += road1; }
        last = y;
      }
      gs = slip / road; gt = turned / n; deep = `para o fundo escorrega ${(gs * 100).toFixed(0)}%, virada ${(gt * 100).toFixed(0)}% do tempo`;
      if (!(gs <= 0.15 && gt > 0.6)) deep += ' (fora)';
    }
    res.push({ stage: 'visita', fundo: deep, n: { fundo: { slip: gs, turned: gt > 0.6 ? 1 : 0 } } });
    res.push({ n: { visit: jump }, visita: `${pose} a ${max.toFixed(0)} px/s, tranco ${jump.toFixed(0)}` });
    return res;
  });
  // Metas, com `--check`: apoio firme, passo igual, nada arranca nem para de uma vez.
  const LIMIT = { jerk: 24, vert: 12, visit: 16 };
  for (const r of out) { if (r.n?.fundo && !(r.n.fundo.slip <= 0.15 && r.n.fundo.turned > 0.7)) bad.push(`${sp} ${r.stage}: para o fundo, ${r.fundo}`); for (const [k, m] of Object.entries(LIMIT)) if (r.n?.[k] > m) bad.push(`${sp} ${r.stage ?? 'visita'}: ${k} ${r.n[k].toFixed(1)} (até ${m})`); for (const g of ['walk', 'run']) if (r.n?.[g] && (r.n[g].slip > 0.1 || r.n[g].odd > 0.02)) bad.push(`${sp} ${r.stage} ${g}: escorrega ${(r.n[g].slip * 100).toFixed(0)}%, passo irregular ${(r.n[g].odd * 100).toFixed(0)}%`); delete r.n; }
  console.log(`\n${sp}`); for (const r of out) for (const [n, v] of Object.entries(r)) if (n !== 'stage') console.log(`  ${(r.stage ?? '').padEnd(6)} ${n.padEnd(9)} ${v}`);
  await page.close();
}
await Promise.all((process.env.KIND?.split(',') ?? ['dragon', 'capybara', 'dog']).map(audit)); await b.close();
if (process.argv.includes('--check')) { console.log(bad.length ? `\nFora da meta:\n  ${bad.join('\n  ')}` : '\nTudo dentro da meta.'); process.exit(bad.length ? 1 : 0); }
