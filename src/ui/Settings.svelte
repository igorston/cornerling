<script lang="ts">
  import { CITIES } from '../data/cities';
  import { TXT } from '../data/strings';
  import { SPECIES } from '../species';
  import { copiedLine, LIVES, PAUSES, prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const toggles = ['big', 'plain', 'calm', 'pinned', 'keys'] as const;
  let pending = $state<{ name: string; apply: () => void } | null>(null);
  let message = $state('');
  let wipe = $state(false);

  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement, file = input.files?.[0];
    message = '';
    pending = null;
    if (!file) return;
    pending = act.restore(await file.text());
    if (!pending) message = TXT.loadBad;
    input.value = '';
  }
  let stuck = $state(false);
  async function auto(what: 'choose' | 'resume' | 'stop') { stuck = !(await act.autoCopy(what)); }
  function replace() { pending?.apply(); pending = null; message = TXT.loadDone; }
</script>

<h2 id="set-comfort">{TXT.prefs.comfort}</h2>
<div role="group" aria-labelledby="set-comfort">
  {#each toggles as k (k)}
    <label class="row check"><input type="checkbox" role="switch" bind:checked={prefs[k]} onchange={() => act.changed()} /> {TXT.prefs[k]}</label>
  {/each}
</div>
<h2 id="set-company">{TXT.prefs.company}</h2>
<div role="group" aria-labelledby="set-company">
  {#if SPECIES.length > 1}
    <label class="row">{TXT.swap}
      <select value={act.pet.sp.id} onchange={(e) => act.swap(e.currentTarget.value)}>
        {#each SPECIES as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
      </select>
    </label>
  {/if}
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
</div>
<h2>{TXT.sky.label}</h2>
<label class="row">{TXT.sky.city}
  <select bind:value={prefs.city} onchange={() => act.changed()} aria-describedby="sky-note">
    <option value="">{TXT.sky.off}</option>
    {#each CITIES as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
  </select>
</label>
<p class="note" id="sky-note">{TXT.sky.note} <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>
<h2 id="set-data">{TXT.backup}</h2>
<div class="row" role="group" aria-labelledby="set-data">
  <button type="button" class="btn" onclick={() => act.backup()}>{TXT.save}</button>
  <label class="btn file">{TXT.load}<input type="file" accept=".txt,text/plain" onchange={pick} /></label>
</div>
{#if pending}
  <p role="alert">{TXT.loadAsk(pending.name)} <button type="button" class="btn" onclick={replace}>{TXT.loadYes}</button> <button type="button" class="btn quiet" onclick={() => (pending = null)}>{TXT.loadNo}</button></p>
{/if}
<p role="status">{message}</p>
{#if ui.copy !== 'none' && ui.hasSave}
  {#if ui.copy === 'off'}
    <div class="row"><button type="button" class="btn" onclick={() => auto('choose')} aria-describedby="copy-note">{TXT.copy.choose}</button></div>
    <p class="note" id="copy-note">{TXT.copy.note}</p>
  {:else}
    <p>{ui.copy === 'on' ? TXT.copy.on(ui.copyName) : TXT.copy.paused(ui.copyName)}</p>
    <div class="row">{#if ui.copy === 'paused'}<button type="button" class="btn" onclick={() => auto('resume')}>{TXT.copy.resume}</button>{/if}<button type="button" class="btn quiet" onclick={() => auto('stop')}>{TXT.copy.stop}</button></div>
  {/if}
{/if}
{#if stuck}<p role="alert">{TXT.copy.fail}</p>{/if}
<p>{TXT.copy.last}: {copiedLine()}</p>
<h2>{TXT.idea.title}</h2>
<p class="note"><a href="https://github.com/igorston/cornerling/issues" target="_blank" rel="noreferrer">{TXT.idea.link}</a>. {TXT.idea.note}</p>
<div class="row"><button type="button" class="btn danger" onclick={() => (wipe = true)} aria-expanded={wipe}>{TXT.reset.button}</button></div>
{#if wipe}
  <p role="alert">{TXT.reset.ask} <button type="button" class="btn danger" onclick={() => act.reset()}>{TXT.reset.yes}</button> <button type="button" class="btn quiet" onclick={() => (wipe = false)}>{TXT.reset.no}</button></p>
{/if}

<style>
  a { color: #73eff7; }
  .row { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-height: 32px; }
  .note { margin: 2px 0 6px; color: #94b0c2; }
  select { max-width: 100%; }
  /* Chave de liga e desliga: a posição e a marca dizem o estado, não só a cor. */
  input[type='checkbox'] { appearance: none; flex: none; position: relative; width: 36px; height: 20px; margin: 0 4px 0 0; background: #333c57; border: 2px solid #94b0c2; cursor: pointer; }
  input[type='checkbox']::before { content: ''; position: absolute; left: 2px; top: 2px; width: 12px; height: 12px; background: #94b0c2; transition: left 0.12s; }
  input[type='checkbox']:checked { background: #257179; border-color: #a7f070; }
  input[type='checkbox']:checked::before { left: 18px; background: #a7f070; }
  .check { cursor: pointer; }
  .file { display: inline-flex; align-items: center; }
  .file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; }
  .file:focus-within { outline: 2px solid #ffcd75; outline-offset: 2px; }
  p { margin: 6px 0; }
  @media (forced-colors: active) { input[type='checkbox'] { appearance: auto; width: 18px; } input[type='checkbox']::before { content: none; } }
</style>
