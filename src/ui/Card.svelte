<script lang="ts">
  import { artUrl } from '../art/textures';
  import { ageDays, coat } from '../core/life';
  import { CLIMATES } from '../species/species';
  import { fit, TXT } from '../data/strings';
  import { BAL } from '../data/balance';
  import { skyLine, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const pet = $derived((ui.rev, act.pet));
  const life = $derived((ui.rev, act.pet.life));
  const s = $derived(Math.round(ui.spirit));
  const paid = $derived((ui.coins, ui.rev, act.pet.paidToday));
  const why = $derived((ui.spirit, ui.mood, act.pet.spiritWhy));
  const facts = $derived([
    // Quem só tem uma variação não precisa dizer qual.
    ...(Object.keys(pet.sp.variants).length > 1 ? [pet.variant.name] : []),
    ...(life.rare ? [TXT.rares[life.rare]] : []),
    ...(life.sex ? [TXT.sexes[life.sex]] : []),
    pet.temper.name, pet.sp.stages[life.stage], TXT.gen(life.gen), TXT.age(ageDays(life, pet.now)),
  ].map((x) => fit(x, life.sex)));
  const climates = (like: number) => CLIMATES.filter((c) => pet.variant.feels[c].like === like).map((c) => TXT.card.climates[c]).join(', ');
  const portrait = $derived(ui.rev < 0 ? '' : pet.unborn ? artUrl(`${pet.sp.id}/egg`, `${pet.sp.id}:${life.element}`) : artUrl(`${pet.sp.id}/${life.stage}/${s < 35 ? 'head' : 'head-happy'}`, coat(pet.sp, life)));
  function rename(e: Event) { act.pet.life.name = (e.currentTarget as HTMLInputElement).value.trim().slice(0, 16); act.changed(); }
</script>

<div class="card">
  <div class="portrait frame"><img src={portrait} alt="" /></div>
  <div class="about">
    <label>{TXT.name} <input type="text" maxlength="16" value={life.name} placeholder={TXT.noName} oninput={rename} onchange={() => act.nameIt(act.pet.life.name)} autocomplete="off" spellcheck="false" /></label>
    {#if pet.unborn}
      <p>{TXT.unborn}</p>
    {:else}
      <ul class="facts">{#each facts as f (f)}<li>{f}</li>{/each}</ul>

  <h2>{TXT.spirit}: {fit(TXT.mood[ui.mood], ui.sex)}, {s}%</h2>
  <dl>
    {#if why.up.length}<dt class="up">{TXT.card.up}</dt><dd>{why.up.map((w) => TXT.card.why[w]).join(', ')}</dd>{/if}
    {#if why.down.length}<dt class="down">{TXT.card.down}</dt><dd>{why.down.map((w) => TXT.card.why[w]).join(', ')}</dd>{/if}
    {#if !why.up.length && !why.down.length}<dt class="sr">{TXT.spirit}</dt><dd class="all">{TXT.card.even}</dd>{/if}
    <dt>{TXT.card.paid}</dt><dd><span class="pips" aria-hidden="true">{#each { length: BAL.coins.careMax } as _, i}<i class:done={i < paid}></i>{/each}</span>{TXT.card.paidOf(paid, BAL.coins.careMax, BAL.coins.useful)}</dd>
    <dt>{TXT.weather.now}</dt><dd class="now"><img src={artUrl(`icon/sky-${ui.sky}`)} alt="" />{skyLine()}</dd>
    {#if climates(1)}<dt>{TXT.card.loves}</dt><dd>{climates(1)}</dd>{/if}
    {#if climates(-1)}<dt>{TXT.card.hates}</dt><dd>{climates(-1)}</dd>{/if}
  </dl>
    {/if}
  </div>
</div>

<style>
  .card { display: flex; align-items: flex-start; gap: 10px; }
  .portrait { flex: none; display: grid; place-items: center; width: 64px; height: 60px; margin: 2px; background: linear-gradient(#3b5dc9 60%, #257179 60%); }
  .portrait img { width: 56px; height: 52px; object-fit: contain; image-rendering: pixelated; }
  .about { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; }
  .card .about h2 { margin: 0; }
  label { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  input { width: 12em; max-width: 100%; font-weight: 600; }
  p { margin: 0; }
  .facts { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
  .facts li { padding: 0 5px; background: #333c57; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
  dt { font-weight: 600; color: #94b0c2; }
  .up { color: #a7f070; }
  .down { color: #ef7d57; }
  .up::before { content: '+ ' / ''; }
  .down::before { content: '- ' / ''; }
  dd { margin: 0; }
  .now { display: flex; align-items: center; gap: 6px; }
  .now img { width: 16px; height: 16px; image-rendering: pixelated; }
  /* Um quadradinho por cuidado: cheio é o que já rendeu. */
  .pips { display: inline-flex; gap: 3px; margin-right: 8px; }
  .pips i { width: 9px; height: 9px; border: 2px solid #94b0c2; }
  .pips .done { background: #ffcd75; border-color: #ffcd75; }
  .all { grid-column: 1 / -1; }
</style>
