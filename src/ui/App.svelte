<script lang="ts">
  import { tick } from 'svelte';
  import { artUrl } from '../art/textures';
  import type { Need } from '../core/pet';
  import { TXT } from '../data/strings';
  import Album from './Album.svelte';
  import Bar from './Bar.svelte';
  import Menu from './Menu.svelte';
  import Shop from './Shop.svelte';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const tabs = ['menu', 'shop', 'album'] as const;
  const icons: [Need, string][] = [['food', 'feed'], ['water', 'water'], ['energy', 'sleep'], ['fun', 'play']];
  const low = $derived(icons.filter(([k]) => ui.needs[k] < 35));
  let sheet = $state<HTMLElement>();
  let back: HTMLElement | null = null;

  // Ao abrir, o foco entra no painel; ao fechar, volta para o botão do menu.
  $effect(() => {
    const open = !!ui.panel;
    void tick().then(() => {
      if (open && sheet && !sheet.contains(sheet.ownerDocument.activeElement)) {
        back = sheet.parentElement!.querySelector<HTMLElement>('[data-menu]');
        sheet.querySelector<HTMLElement>('[aria-selected=true]')?.focus();
      } else if (!open && back) { back.focus(); back = null; }
    });
  });
  function arrows(e: KeyboardEvent) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    ui.panel = tabs[(tabs.indexOf(ui.panel!) + step + tabs.length) % tabs.length];
    void tick().then(() => sheet?.querySelector<HTMLElement>('[aria-selected=true]')?.focus());
  }
</script>

<div class="over" inert={!!ui.panel}>
  <div class="alerts">
    {#if !ui.open}
      {#each low as [k, icon] (k)}
        <span class="pill" title={`${TXT.needs[k]}: ${TXT.low}`}><img src={artUrl(`icon/${icon}`)} alt={`${TXT.needs[k]}: ${TXT.low}`} /><img src={artUrl('icon/alert')} alt="" /></span>
      {/each}
    {/if}
    {#if ui.egg === 'ready' || (ui.egg === 'cold' && ui.open)}
      <button type="button" class="pill" onclick={() => act.egg()}><img src={artUrl('icon/pet')} alt="" />{ui.egg === 'ready' ? TXT.openEgg : TXT.warmEgg}</button>
    {/if}
    {#if !ui.named && ui.open}<button type="button" class="pill" onclick={() => (ui.panel = 'menu')}>{TXT.giveName}</button>{/if}
  </div>
  <Bar {act} />
</div>

{#if ui.panel}
  <div class="sheet" role="dialog" aria-label={TXT.tabs[ui.panel]} bind:this={sheet}>
    <header>
      <div role="tablist" tabindex="-1" onkeydown={arrows}>
        {#each tabs as t (t)}
          <button type="button" role="tab" id={`tab-${t}`} aria-controls="panel" aria-selected={ui.panel === t} tabindex={ui.panel === t ? 0 : -1} onclick={() => (ui.panel = t)}>{TXT.tabs[t]}</button>
        {/each}
      </div>
      <button type="button" class="close" onclick={() => (ui.panel = null)}>{TXT.close}</button>
    </header>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="body" id="panel" role="tabpanel" tabindex="0" aria-labelledby={`tab-${ui.panel}`}>
      {#if ui.panel === 'menu'}<Menu {act} />{:else if ui.panel === 'shop'}<Shop {act} />{:else}<Album {act} />{/if}
    </div>
  </div>
{/if}
<p class="sr" aria-live="polite">{ui.say}</p>

<style>
  .alerts { position: absolute; left: 6px; top: 6px; display: flex; flex-wrap: wrap; gap: 4px; }
  .pill { display: flex; align-items: center; gap: 3px; min-height: 22px; padding: 2px 5px; background: #1a1c2c; color: #f4f4f4; border: 0; border-radius: 4px; font: inherit; font-weight: 600; }
  button.pill { min-height: 28px; padding: 2px 9px; background: #3b5dc9; cursor: pointer; }
  .pill img { width: 16px; height: 16px; image-rendering: pixelated; }
  .sheet { position: absolute; inset: 0; display: flex; flex-direction: column; background: #1a1c2c; color: #f4f4f4; line-height: 1.4; }
  header { display: flex; justify-content: space-between; gap: 8px; padding: 5px 8px; border-bottom: 2px solid #333c57; }
  [role='tablist'] { display: flex; gap: 4px; }
  [role='tab'] { background: transparent; }
  [role='tab'][aria-selected='true'] { background: #333c57; box-shadow: inset 0 -3px #ffcd75; }
  .body { flex: 1; min-height: 0; overflow: auto; padding: 8px 12px; scrollbar-color: #566c86 transparent; }
  .sheet :global(button), .sheet :global(select), .sheet :global(input[type='text']) { font: inherit; min-height: 28px; padding: 3px 10px; color: #f4f4f4; border: 0; border-radius: 4px; }
  .sheet :global(button) { background-color: #3b5dc9; cursor: pointer; }
  .sheet header :global([role='tab']) { background-color: transparent; }
  .sheet header :global([role='tab'][aria-selected='true']) { background-color: #333c57; }
  .sheet :global(button[aria-disabled='true']) { background-color: #333c57; cursor: not-allowed; }
  .sheet :global(select), .sheet :global(input[type='text']) { background: #333c57; }
  .sheet :global(:focus-visible), .pill:focus-visible { outline: 2px solid #ffcd75; outline-offset: 1px; }
  .body:focus-visible { outline-offset: -2px; }
  :global(.sr) { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (forced-colors: active) { .pill, .sheet :global(button) { border: 1px solid ButtonText; } [role='tab'][aria-selected='true'] { outline: 2px solid Highlight; } }
</style>
