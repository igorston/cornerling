<script lang="ts">
  import { BAL } from '../data/balance';
  import { TXT } from '../data/strings';
  import { prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const tricks = $derived((ui.rev, act.pet.sp.tricks.map((t) => ({ ...t, done: Math.min(BAL.trainings, act.pet.tricks[t.id] ?? 0), can: act.pet.canLearn(t.id) }))));
  let message = $state('');
  function start(min: number) { prefs.focus = min; act.focus(min); ui.screen = null; }
  function train(id: string) {
    const r = act.train(id);
    if (r === 'ok') ui.screen = null;
    else message = TXT.trained[r];
  }
</script>

<h3>{TXT.focus.title}</h3>
{#if ui.focusLeft !== null}
  <p class="row">{TXT.focus.left(ui.focusLeft)} <button type="button" onclick={() => act.focus(0)}>{TXT.focus.stop}</button></p>
{:else}
  <p>{TXT.focus.about}</p>
  <div class="row">
    {#each BAL.focus as min (min)}<button type="button" onclick={() => start(min)}>{TXT.focus.start(min)}</button>{/each}
  </div>
{/if}

<h3>{TXT.tricks.title}</h3>
<p>{TXT.tricks.about}</p>
<ul>
  {#each tricks as t (t.id)}
    <li>
      <span>{t.name}</span>
      <span class="dots" role="img" aria-label={TXT.tricks.progress(t.done, BAL.trainings)}>{#each { length: BAL.trainings } as _, i}<i class:on={i < t.done}></i>{/each}</span>
      <button type="button" aria-disabled={!t.can} onclick={() => t.can && train(t.id)}>{!t.can ? TXT.tricks.later : t.done >= BAL.trainings ? TXT.tricks.ask : TXT.tricks.train}<span class="sr"> {t.name}</span></button>
    </li>
  {/each}
</ul>
<p role="status">{message}</p>

<style>
  h3 { margin: 10px 0 2px; font-size: 1em; color: #ffcd75; }
  h3:first-child { margin-top: 0; }
  p { margin: 0 0 6px; color: #94b0c2; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: #f4f4f4; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: 1fr auto 7.5em; align-items: center; gap: 12px; min-height: 36px; border-top: 1px solid #333c57; }
  .dots { display: flex; gap: 4px; }
  i { width: 10px; height: 10px; border: 2px solid #94b0c2; border-radius: 50%; }
  i.on { background: #a7f070; border-color: #a7f070; }
  @media (forced-colors: active) { i.on { background: Highlight; forced-color-adjust: none; } }
</style>
