<script lang="ts">
  import { tick } from 'svelte';
  import { artUrl } from '../art/textures';
  import type { Need } from '../core/pet';
  import { fit, TXT } from '../data/strings';
  import Album from './Album.svelte';
  import Bar from './Bar.svelte';
  import Dropdown from './Dropdown.svelte';
  import Settings from './Settings.svelte';
  import Shop from './Shop.svelte';
  import Focus from './Focus.svelte';
  import { ui, type Actions, type Screen } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const icons: [Need, string][] = [['food', 'feed'], ['water', 'water'], ['energy', 'sleep'], ['fun', 'play']];
  const low = $derived(icons.filter(([k]) => ui.needs[k] < 35));
  let over = $state<HTMLElement>();
  let title = $state<HTMLElement>();
  let wasOpen = false;

  // Ao abrir uma tela, o foco vai para o título; ao fechar tudo, volta para o botão do menu.
  $effect(() => {
    const screen = ui.screen, open = !!screen || ui.menu;
    void tick().then(() => {
      if (screen) title?.focus();
      // Só para quem está no teclado: com o mouse, o foco no botão deixaria a barra aberta.
      else if (!open && wasOpen && ui.byKeys) over?.querySelector<HTMLElement>('[data-menu]')?.focus();
      wasOpen = open;
    });
  });
  function choose(s: Screen) { ui.last = s; ui.screen = s; ui.menu = false; }
  function back() { ui.screen = null; ui.menu = true; }
  /** Clique fora da lista fecha, sem acionar o que estiver embaixo. */
  function outside(e: PointerEvent) { e.stopPropagation(); ui.menu = false; }
</script>

<div class="over" inert={!!ui.screen} bind:this={over}>
  <div class="alerts">
    {#if !ui.open}
      {#each low as [k, icon] (k)}
        <span class="pill" title={`${TXT.needs[k]}: ${TXT.low}`}><img src={artUrl(`icon/${icon}`)} alt={`${TXT.needs[k]}: ${TXT.low}`} /><img src={artUrl('icon/alert')} alt="" /></span>
      {/each}
    {/if}
    {#if ui.egg === 'ready' || (ui.egg === 'cold' && ui.open)}
      <button type="button" class="pill" onclick={() => act.egg()}><img src={artUrl('icon/pet')} alt="" />{ui.egg === 'ready' ? (act.pet.sp.say.openEgg ?? TXT.openEgg) : (act.pet.sp.say.warmEgg ?? TXT.warmEgg)}</button>
    {/if}
    {#if ui.suitor}
      <button type="button" class="pill" onclick={() => act.court()}><img src={artUrl('icon/pet')} alt="" />{TXT.court}</button>
    {/if}
    {#if !ui.named && ui.open && !ui.tip}<button type="button" class="pill" onclick={() => choose('settings')}>{TXT.giveName}</button>{/if}
    {#if ui.tip}<p class="tip">{fit(TXT.tips[ui.tip], ui.sex)} <button type="button" class="pill" onclick={() => act.tipSeen()}>{TXT.gotIt}</button></p>{/if}
  </div>
  <Bar {act} />
  {#if ui.menu}
    <div class="outside" aria-hidden="true" onpointerdown={outside}></div>
    <Dropdown {choose} close={() => (ui.menu = false)} />
  {/if}
</div>

{#if ui.screen}
  <div class="sheet" role="dialog" aria-labelledby="screen-title">
    <header>
      <button type="button" onclick={back}>{TXT.back}</button>
      <h2 id="screen-title" tabindex="-1" bind:this={title}>{TXT.screens[ui.screen]}</h2>
      <button type="button" onclick={() => (ui.screen = null)}>{TXT.close}</button>
    </header>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="body" role="region" aria-labelledby="screen-title" tabindex="0">
      {#if ui.screen === 'settings'}<Settings {act} />{:else if ui.screen === 'focus'}<Focus {act} />{:else if ui.screen === 'shop'}<Shop {act} />{:else}<Album {act} />{/if}
    </div>
  </div>
{/if}
<p class="sr" aria-live="polite">{ui.say}</p>

<style>
  .alerts { position: absolute; left: 6px; right: 6px; top: 6px; align-items: flex-start; pointer-events: none; display: flex; flex-wrap: wrap; gap: 4px; }
  .pill { display: flex; align-items: center; gap: 3px; min-height: 22px; padding: 2px 5px; background: #1a1c2c; color: #f4f4f4; border: 0; border-radius: 4px; font: inherit; font-weight: 600; }
  button.pill { min-height: 28px; padding: 2px 9px; background: #3b5dc9; cursor: pointer; }
  button.pill { pointer-events: auto; }
  .tip button.pill { min-height: 24px; }
  .pill img { width: 16px; height: 16px; image-rendering: pixelated; }
  .tip { display: flex; align-items: center; gap: 8px; margin: 0; padding: 2px 2px 2px 8px; background: #1a1c2c; border-radius: 4px; line-height: 1.3; }
  .outside { position: absolute; inset: 0; }
  .sheet { position: absolute; inset: 0; display: flex; flex-direction: column; background: #1a1c2c; color: #f4f4f4; line-height: 1.4; }
  header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; padding: 5px 8px; border-bottom: 2px solid #333c57; }
  header button:first-child { justify-self: start; }
  header button:last-child { justify-self: end; }
  h2 { margin: 0; font-size: 1.15em; outline: none; }
  .body { flex: 1; min-height: 0; overflow: auto; padding: 8px 12px; scrollbar-color: #566c86 transparent; }
  .sheet :global(button), .sheet :global(select), .sheet :global(input[type='text']) { font: inherit; min-height: 28px; padding: 3px 10px; color: #f4f4f4; border: 0; border-radius: 4px; }
  .sheet :global(button) { background-color: #3b5dc9; cursor: pointer; }
  .sheet :global(button[aria-disabled='true']) { background-color: #333c57; cursor: not-allowed; }
  .sheet :global(select), .sheet :global(input[type='text']) { background: #333c57; }
  .sheet :global(button:focus-visible), .sheet :global(input:focus-visible), .sheet :global(select:focus-visible), .body:focus-visible, .pill:focus-visible { outline: 2px solid #ffcd75; outline-offset: 1px; }
  .body:focus-visible { outline-offset: -2px; }
  :global(.sr) { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (forced-colors: active) { .pill, .sheet :global(button) { border: 1px solid ButtonText; } }
</style>
