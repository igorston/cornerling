<script lang="ts">
  import { fit, TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  function start() { act.focus(true); ui.screen = null; }
</script>

<p>{fit(TXT.focus.about, ui.sex)}</p>
{#if ui.focusFor !== null}
  <p class="row">{TXT.focus.since(ui.focusFor)} <button type="button" onclick={() => act.focus(false)}>{TXT.focus.stop}</button></p>
{:else}
  <div class="row"><button type="button" onclick={start}>{TXT.focus.begin}</button></div>
{/if}

<style>
  p { margin: 0 0 10px; color: #94b0c2; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: #f4f4f4; }
</style>
