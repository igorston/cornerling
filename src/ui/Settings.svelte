<script lang="ts">
  import { ageDays } from '../core/life';
  import { CITIES } from '../data/cities';
  import { fit, TXT } from '../data/strings';
  import { SPECIES } from '../species';
  import { LIVES, PAUSES, prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const life = $derived((ui.rev, act.pet.life));
  const toggles = ['pinned', 'big', 'calm', 'keys'] as const;
  let pending = $state<{ name: string; apply: () => void } | null>(null);
  let message = $state('');
  let wipe = $state(false);

  function rename(e: Event) { act.pet.life.name = (e.currentTarget as HTMLInputElement).value.trim().slice(0, 16); act.changed(); }
  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement, file = input.files?.[0];
    message = '';
    pending = null;
    if (!file) return;
    pending = act.restore(await file.text());
    if (!pending) message = TXT.loadBad;
    input.value = '';
  }
  function replace() { pending?.apply(); pending = null; message = TXT.loadDone; }
</script>

{#if act.pet.unborn}<p class="who">{TXT.unborn}</p>{:else}<p class="who">{fit([
  // Quem só tem uma variação não precisa dizer qual.
  ...(Object.keys(act.pet.sp.variants).length > 1 ? [act.pet.variant.name] : []),
  ...(life.sex ? [TXT.sexes[life.sex]] : []),
  act.pet.temper.name, act.pet.sp.stages[life.stage], TXT.gen(life.gen), TXT.age(ageDays(life, act.pet.now)),
].join(', '), life.sex)}.</p>{/if}
<label class="row">{TXT.name} <input type="text" maxlength="16" value={life.name} placeholder={TXT.noName} oninput={rename} autocomplete="off" spellcheck="false" /></label>
{#if SPECIES.length > 1}
  <label class="row">{TXT.swap}
    <select value={act.pet.sp.id} onchange={(e) => act.swap(e.currentTarget.value)}>
      {#each SPECIES as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
    </select>
  </label>
{/if}
{#each toggles as k (k)}
  <label class="row check"><input type="checkbox" bind:checked={prefs[k]} onchange={() => act.changed()} /> {TXT.prefs[k]}</label>
{/each}
<label class="row">{TXT.prefs.life}
  <select bind:value={prefs.life} onchange={() => act.changed()}>
    {#each LIVES as l (l)}<option value={l}>{TXT.prefs.lives[l]}</option>{/each}
  </select>
</label>
<label class="row">{TXT.prefs.pause}
  <select bind:value={prefs.pause} onchange={() => act.changed()}>
    {#each PAUSES as n (n)}<option value={n}>{n ? TXT.prefs.pauseMin(n) : TXT.prefs.pauseOff}</option>{/each}
  </select>
</label>
<label class="row">{TXT.sky.label}
  <select bind:value={prefs.city} onchange={() => act.changed()} aria-describedby="sky-note">
    <option value="">{TXT.sky.off}</option>
    {#each CITIES as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
  </select>
</label>
<p class="who" id="sky-note">{TXT.sky.note} <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>
<div class="row" role="group" aria-label={TXT.backup}>
  {TXT.backup}
  <button type="button" onclick={() => act.backup()}>{TXT.save}</button>
  <label class="file">{TXT.load}<input type="file" accept=".txt,text/plain" onchange={pick} /></label>
</div>
{#if pending}
  <p role="alert">{TXT.loadAsk(pending.name)} <button type="button" onclick={replace}>{TXT.loadYes}</button> <button type="button" onclick={() => (pending = null)}>{TXT.loadNo}</button></p>
{/if}
<p role="status">{message}</p>
<div class="row"><button type="button" class="danger" onclick={() => (wipe = true)} aria-expanded={wipe}>{TXT.reset.button}</button></div>
{#if wipe}
  <p role="alert">{TXT.reset.ask} <button type="button" class="danger" onclick={() => act.reset()}>{TXT.reset.yes}</button> <button type="button" onclick={() => (wipe = false)}>{TXT.reset.no}</button></p>
{/if}

<style>
  .who { margin: 0 0 6px; color: #94b0c2; }
  a { color: #73eff7; }
  .row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 28px; }
  input[type='text'] { width: 12em; }
  input[type='checkbox'] { width: 18px; height: 18px; margin: 0; accent-color: #a7f070; }
  .file { position: relative; padding: 4px 10px; background: #3b5dc9; border-radius: 4px; cursor: pointer; }
  .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; }
  .file:focus-within { outline: 2px solid #ffcd75; outline-offset: 1px; }
  p { margin: 6px 0; }
  :is(.row, p) button.danger { background-color: #b13e53; }
  @media (forced-colors: active) { .file, input[type='text'], select { outline: 1px solid ButtonText; } }
</style>
