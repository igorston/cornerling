<script lang="ts">
  import { BAL } from '../data/balance';
  import { fit, TXT } from '../data/strings';
  import { prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  function start(min: number) { prefs.focus = min; act.focus(min); ui.screen = null; }
</script>

{#if ui.focusLeft !== null}
  <p class="row">{TXT.focus.left(ui.focusLeft)} <button type="button" onclick={() => act.focus(null)}>{TXT.focus.stop}</button></p>
{:else}
  <p>{fit(TXT.focus.about, ui.sex)}</p>
  <div class="row">
    {#each BAL.focus as min (min)}<button type="button" aria-label={TXT.focus.long(min)} onclick={() => start(min)}>{TXT.focus.start(min)}</button>{/each}
  </div>
{/if}

<style>
  p { margin: 0 0 10px; color: #94b0c2; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: #f4f4f4; }
</style>
