<script lang="ts">
  import { ageDays } from '../core/life';
  import { TXT } from '../data/strings';
  import { PAUSES, prefs, ui, type Actions, type Prefs } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const life = $derived((ui.rev, act.pet.life));
  const toggles: (keyof Omit<Prefs, 'pause'>)[] = ['pinned', 'big', 'calm', 'keys'];
  let pending = $state<{ name: string; apply: () => void } | null>(null);
  let message = $state('');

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

<p class="who">{TXT.element[life.element]}, {TXT.temper[life.temper]}, {TXT.stage[life.stage]}, {TXT.gen(life.gen)}, {TXT.age(ageDays(life, act.pet.now))}.</p>
<label class="row">{TXT.name} <input type="text" maxlength="16" value={life.name} placeholder={TXT.noName} oninput={rename} autocomplete="off" spellcheck="false" /></label>
{#each toggles as k (k)}
  <label class="row check"><input type="checkbox" bind:checked={prefs[k]} onchange={() => act.changed()} /> {TXT.prefs[k]}</label>
{/each}
<label class="row">{TXT.prefs.pause}
  <select bind:value={prefs.pause} onchange={() => act.changed()}>
    {#each PAUSES as n (n)}<option value={n}>{n ? TXT.prefs.pauseMin(n) : TXT.prefs.pauseOff}</option>{/each}
  </select>
</label>
<div class="row" role="group" aria-label={TXT.backup}>
  {TXT.backup}
  <button type="button" onclick={() => act.backup()}>{TXT.save}</button>
  <label class="file">{TXT.load}<input type="file" accept=".txt,text/plain" onchange={pick} /></label>
</div>
{#if pending}
  <p role="alert">{TXT.loadAsk(pending.name)} <button type="button" onclick={replace}>{TXT.loadYes}</button> <button type="button" onclick={() => (pending = null)}>{TXT.loadNo}</button></p>
{/if}
<p role="status">{message}</p>

<style>
  .who { margin: 0 0 6px; color: #94b0c2; }
  .row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 28px; }
  input[type='text'] { width: 12em; }
  input[type='checkbox'] { width: 18px; height: 18px; margin: 0; accent-color: #a7f070; }
  .file { position: relative; padding: 4px 10px; background: #3b5dc9; border-radius: 4px; cursor: pointer; }
  .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; }
  .file:focus-within { outline: 2px solid #ffcd75; outline-offset: 1px; }
  p { margin: 6px 0; }
  @media (forced-colors: active) { .file, input[type='text'], select { outline: 1px solid ButtonText; } }
</style>
