<script lang="ts">
  import { TXT } from '../data/strings';
  import { SCREENS, ui, type Screen } from './state.svelte';

  let { choose, close }: { choose: (s: Screen) => void; close: () => void } = $props();
  let list = $state<HTMLElement>();
  // Abre com o foco na primeira opção, como um menu comum.
  $effect(() => { list?.querySelector<HTMLElement>(`[data-go=${ui.last}]`)?.focus(); });

  function keys(e: KeyboardEvent) {
    const items = [...list!.querySelectorAll<HTMLElement>('[role=menuitem]')], at = items.indexOf(list!.ownerDocument.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (e.key === 'Tab') { close(); return; }
    if (to === undefined) return;
    e.preventDefault();
    items[(to + items.length) % items.length].focus();
  }
</script>

<div class="menu" role="menu" aria-label={TXT.menu} tabindex="-1" bind:this={list} onkeydown={keys}>
  {#each SCREENS as s (s)}
    <button type="button" role="menuitem" tabindex="-1" data-go={s} onclick={() => choose(s)}>{TXT.screens[s]}</button>
  {/each}
</div>

<style>
  .menu { position: absolute; right: 4px; bottom: calc(var(--btn) + 12px); display: grid; min-width: 9em; max-height: calc(100cqh - var(--btn) - 14px); overflow: auto; padding: 4px; background: #1a1c2c; border: 2px solid #566c86; border-radius: 4px; }
  button { min-height: calc(var(--btn) - 2px); padding: 0 12px; text-align: left; font: inherit; font-weight: 600; color: #f4f4f4; background: none; border: 0; border-radius: 3px; cursor: pointer; }
  button:hover, button:focus { background: #3b5dc9; outline: none; }
  button:focus-visible { outline: 2px solid #ffcd75; outline-offset: -2px; }
  @media (forced-colors: active) { button:focus { outline: 3px solid Highlight; outline-offset: -3px; } }
</style>
