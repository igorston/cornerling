<script lang="ts">
  import { artUrl } from '../art/textures';
  import { TXT } from '../data/strings';
  import { ICONS, SCREENS, ui, type Screen } from './state.svelte';

  let { choose, arrange, close }: { choose: (s: Screen) => void; arrange: () => void; close: () => void } = $props();
  let list = $state<HTMLElement>();
  // Abre com o foco na última opção usada, como um menu comum.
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

<div class="menu frame" role="menu" aria-label={TXT.menu} tabindex="-1" bind:this={list} onkeydown={keys}>
  {#each SCREENS as s (s)}
    <button type="button" role="menuitem" tabindex="-1" data-go={s} onclick={() => choose(s)} onpointerenter={(e) => e.currentTarget.focus()}><img src={artUrl(`icon/${ICONS[s]}`)} alt="" />{TXT.screens[s]}{#if s === 'album' && ui.fresh}<i class="new">{ui.fresh}<span class="sr"> {TXT.stamps.fresh}</span></i>{/if}</button>
  {/each}
  <button type="button" role="menuitem" tabindex="-1" onclick={arrange} onpointerenter={(e) => e.currentTarget.focus()}><img src={artUrl('icon/arrange')} alt="" />{ui.inside ? TXT.arrange.titleIn : TXT.arrange.title}</button>
</div>

<style>
  .menu { position: absolute; right: 6px; bottom: calc(var(--btn) + 22px); display: grid; min-width: 9em; max-height: calc(100cqh - var(--btn) - 28px); overflow: auto; padding: 4px; }
  /* A setinha marca a opção escolhida, como nos menus de jogo: não depende só da cor. */
  button { position: relative; display: flex; align-items: center; gap: 8px; min-height: 28px; padding: 1px 14px 1px 20px; text-align: left; font: var(--px)/1.25 var(--pix); color: #f4f4f4; background: none; border: 0; cursor: pointer; }
  button::before { content: ''; position: absolute; left: 6px; width: 4px; height: 14px; background: #ffcd75; clip-path: polygon(0 0, 50% 0, 50% 28%, 100% 28%, 100% 72%, 50% 72%, 50% 100%, 0 100%); opacity: 0; }
  button:focus { background: #3b5dc9; outline: none; }
  button:focus::before { opacity: 1; }
  button:focus-visible { outline: 2px solid #ffcd75; outline-offset: -2px; }
  .new { margin-left: auto; padding: 0 3px 0 5px; font: 16px/16px var(--pix); color: #1a1c2c; background: #ffcd75; }
  img { width: var(--px); height: var(--px); image-rendering: pixelated; }
  @media (forced-colors: active) { button:focus { outline: 3px solid Highlight; outline-offset: -3px; } }
</style>
