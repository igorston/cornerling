<script lang="ts">
  import { tick } from 'svelte';
  import { artUrl } from '../art/textures';
  import type { Need } from '../core/pet';
  import { BAL } from '../data/balance';
  import { fit, TXT } from '../data/strings';
  import Album from './Album.svelte';
  import Arrange from './Arrange.svelte';
  import Bar from './Bar.svelte';
  import Card from './Card.svelte';
  import Dropdown from './Dropdown.svelte';
  import Settings from './Settings.svelte';
  import Shop from './Shop.svelte';
  import Title from './Title.svelte';
  import { STEPS } from '../core/steps';
  import { ICONS, prefs, SCREENS, skyLine, ui, type Actions, type Screen } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const icons: [Need, string][] = [['food', 'feed'], ['water', 'water'], ['energy', 'sleep'], ['fun', 'play']];
  const low = $derived(icons.filter(([k]) => ui.needs[k] < BAL.low[k]));
  const views = { pet: Card, shop: Shop, album: Album, settings: Settings };
  let over = $state<HTMLElement>();
  let tabs = $state<HTMLElement>();
  let alone = $state<HTMLElement>();
  let wasOpen = false;

  // Ao abrir uma tela, o foco vai para a aba dela; ao fechar tudo, volta para o botão do menu.
  $effect(() => {
    const screen = ui.screen, open = !!screen || ui.menu;
    void tick().then(() => {
      if (screen && ui.title) alone?.focus();
      else if (screen) tabs?.querySelector<HTMLElement>('[aria-selected=true]')?.focus();
      // Só para quem está no teclado: com o mouse, o foco no botão deixaria a barra aberta.
      else if (!open && wasOpen && ui.byKeys && !ui.title && !ui.arrange) over?.querySelector<HTMLElement>('[data-menu]')?.focus();
      wasOpen = open;
    });
  });
  function choose(s: Screen) { ui.last = s; ui.screen = s; ui.menu = false; }
  function keys(e: KeyboardEvent) {
    const at = SCREENS.indexOf(ui.screen!), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: SCREENS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(SCREENS[(to + SCREENS.length) % SCREENS.length]);
  }
  /** Clique fora da lista fecha, sem acionar o que estiver embaixo. */
  function outside(e: PointerEvent) { e.stopPropagation(); ui.menu = false; }
</script>

{#if ui.title}<Title {act} />{:else if ui.arrange}<Arrange {act} />{:else}
<div class="over" inert={!!ui.screen} bind:this={over}>
  <div class="top">
  <div class="alerts">
    {#if !ui.open}
      {#each low as [k, icon] (k)}
        <span class="pill frame" title={`${TXT.needs[k]}: ${TXT.low}`}><img src={artUrl(`icon/${icon}`)} alt={`${TXT.needs[k]}: ${TXT.low}`} /><img src={artUrl('icon/alert')} alt="" /></span>
      {/each}
    {/if}
    {#if ui.egg === 'ready' || (ui.egg === 'cold' && ui.open)}
      <button type="button" class="btn" onclick={() => act.egg()}><img src={artUrl('icon/pet')} alt="" />{ui.egg === 'ready' ? (act.pet.sp.say.openEgg ?? TXT.openEgg) : (act.pet.sp.say.warmEgg ?? TXT.warmEgg)}</button>
    {/if}
    {#if ui.suitor}
      <button type="button" class="btn" onclick={() => act.court()}><img src={artUrl('icon/pet')} alt="" />{TXT.court}</button>
    {/if}
    {#if ui.step}
      <p class="tip frame"><span><b>{TXT.steps.title(prefs.steps.length + 1, STEPS.length)}:</b> {fit(TXT.steps.ask[ui.step], ui.sex)}</span><span class="prize">+{BAL.steps.each}<img src={artUrl('thing/coin')} alt={TXT.coins} /></span>
        {#if ui.step === 'name'}<button type="button" class="btn" onclick={() => choose('pet')}>{TXT.screens.pet}</button>{/if}
        <button type="button" class="btn quiet" aria-label={TXT.steps.skip} title={TXT.steps.skip} onclick={() => act.skipSteps()}><img src={artUrl('icon/close')} alt="" /></button></p>
    {:else if !ui.named && ui.open && !ui.tip}<button type="button" class="btn" onclick={() => choose('pet')}><img src={artUrl('icon/card')} alt="" />{TXT.giveName}</button>{/if}
    {#if ui.tip}<p class="tip frame">{fit(TXT.tips[ui.tip], ui.sex)} <button type="button" class="btn" onclick={() => act.tipSeen()}>{TXT.gotIt}</button></p>{/if}
  </div>
  <!-- O tempo de agora: o ícone fica sempre à vista, e o nome aparece com a barra, se houver lugar. -->
  <div class="sky frame" role="img" aria-label={`${TXT.weather.now}: ${skyLine()}`} title={`${TXT.weather.now}: ${skyLine()}`}>{#if ui.open && !ui.step && !ui.tip}<span>{TXT.weather.names[ui.sky]}</span>{/if}<img src={artUrl(`icon/sky-${ui.sky}`)} alt="" /></div>
  </div>
  {#if ui.open && !ui.screen && (ui.den || ui.inside)}<button type="button" class="btn quiet lens" class:next={!ui.inside} aria-label={ui.inside ? TXT.goOut : TXT.goIn} title={`${ui.inside ? TXT.goOut : TXT.goIn}${prefs.keys ? ' (C)' : ''}`} onclick={() => act.door()}><img src={artUrl(ui.inside ? 'icon/outdoors' : 'icon/indoors')} alt="" /></button>{/if}
  {#if ui.open && !ui.screen && !ui.inside}<button type="button" class="btn quiet lens" aria-label={ui.wide ? TXT.zoomIn : TXT.zoomOut} title={`${ui.wide ? TXT.zoomIn : TXT.zoomOut}${prefs.keys ? (ui.wide ? ' (+)' : ' (-)') : ''}`} onclick={() => act.zoom(0)}><img src={artUrl(ui.wide ? 'icon/zoom-in' : 'icon/zoom-out')} alt="" /></button>{/if}
  <Bar {act} />
  {#if ui.menu}
    <div class="outside" aria-hidden="true" onpointerdown={outside}></div>
    <Dropdown {choose} arrange={() => act.arrange(true)} close={() => (ui.menu = false)} />
  {/if}
</div>
{/if}

{#if ui.screen}
  {@const View = views[ui.screen]}
  <div class="sheet" role="dialog" aria-label={TXT.screens[ui.screen]}>
    <header>
      {#if ui.title}<h2 class="alone" bind:this={alone} tabindex="-1">{TXT.screens.settings}</h2>{:else}<div class="tabs" role="tablist" aria-label={TXT.menu} tabindex="-1" bind:this={tabs} onkeydown={keys}>
        {#each SCREENS as s (s)}
          <button type="button" role="tab" id={`tab-${s}`} aria-selected={ui.screen === s} aria-controls="screen" tabindex={ui.screen === s ? 0 : -1} onclick={() => choose(s)}><img src={artUrl(`icon/${ICONS[s]}`)} alt="" /><span>{TXT.screens[s]}</span></button>
        {/each}
      </div>{/if}
      <button type="button" class="btn quiet close" aria-label={TXT.close} title={`${TXT.close} (Esc)`} onclick={() => (ui.screen = null)}><img src={artUrl('icon/close')} alt="" /></button>
    </header>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="body" id="screen" role={ui.title ? 'region' : 'tabpanel'} aria-label={TXT.screens[ui.screen]} tabindex="0">
      {#key ui.screen}<View {act} />{/key}
    </div>
  </div>
{/if}
<p class="sr" aria-live="polite">{ui.say}</p>

<style>
  img { width: var(--px); height: var(--px); image-rendering: pixelated; }
  .top { position: absolute; inset: 6px 6px auto; display: flex; align-items: flex-start; gap: 6px; pointer-events: none; }
  .sky { flex: none; display: flex; align-items: center; gap: 6px; margin: 2px; padding: 2px 3px; font: var(--px)/1.2 var(--pix); pointer-events: auto; cursor: default; }
  .sky span { padding-left: 5px; }
  /* A casinha fica ao lado da lupa. */
  .lens.next { right: calc(var(--px) + 26px) !important; }
  .lens { position: absolute; right: 6px; top: calc(var(--px) + 22px); display: grid; place-items: center; width: calc(var(--px) + 14px); padding: 0; }
  .alerts { flex: 1; min-width: 0; align-items: flex-start; pointer-events: none; display: flex; flex-wrap: wrap; gap: 6px; }
  .alerts .btn { display: flex; align-items: center; gap: 6px; pointer-events: auto; }
  .pill { display: flex; align-items: center; margin: 2px; padding: 2px 3px; }
  .tip { display: flex; align-items: center; gap: 8px; margin: 2px; padding: 2px 3px 2px 8px; }
  .prize { display: flex; align-items: center; gap: 3px; font: var(--px)/1.2 var(--pix); color: #ffcd75; }
  .sheet .alone { flex: 1; margin: 4px 4px 6px; outline: none; }
  .outside { position: absolute; inset: 0; }
  .sheet { position: absolute; inset: 0; display: flex; flex-direction: column; background: #1a1c2c; line-height: 1.4; }
  header { display: flex; align-items: flex-end; gap: 8px; padding: 4px 6px 0; background: #333c57; box-shadow: inset 0 -2px #566c86; }
  .tabs { flex: 1; min-width: 0; display: flex; gap: 2px; outline: none; }
  /* A aba aberta emenda com a tela; as outras ficam mais baixas e escuras. */
  [role='tab'] { display: flex; align-items: center; gap: 6px; min-height: 26px; margin-top: 4px; padding: 0 9px; font: var(--px)/1.25 var(--pix); color: #f4f4f4; background: #29366f; border: solid #566c86; border-width: 2px 2px 2px; cursor: pointer; }
  [role='tab'] img { display: none; }
  [role='tab']:hover { background: #3b5dc9; }
  [role='tab'][aria-selected='true'] { min-height: 30px; margin-top: 0; color: #ffcd75; background: #1a1c2c; border-bottom-color: #1a1c2c; }
  [role='tab']:focus-visible, .body:focus-visible { outline: 2px solid #ffcd75; outline-offset: -4px; }
  .close { display: grid; place-items: center; width: 28px; margin-bottom: 5px; padding: 0; }
  .body { flex: 1; min-height: 0; overflow: auto; padding: 8px 12px 10px; scrollbar-color: #566c86 #1a1c2c; }
  .body:focus-visible { outline-offset: -2px; }
  .sheet :global(select), .sheet :global(input[type='text']) { font: inherit; min-height: 28px; padding: 3px 8px; color: #f4f4f4; background: #333c57; border: 2px solid #566c86; border-radius: 0; }
  .sheet :global(input:focus-visible), .sheet :global(select:focus-visible) { outline: 2px solid #ffcd75; outline-offset: 1px; }
  .sheet :global(h2) { margin: 10px 0 4px; font: var(--px)/1.25 var(--pix); color: #ffcd75; }
  .sheet :global(h2:first-child) { margin-top: 0; }
  @container (min-width: 640px) { [role='tab'] { padding: 2px 16px; } [role='tab'] img { display: block; } .close { width: 34px; height: 34px; } .body { padding: 14px 20px; } }
  /* Letra grande em janela estreita: só a aba aberta mostra o nome; as outras, o ícone (o nome continua para leitores de tela). */
  @container (max-width: 639px) {
    :global(.stage.big) [role='tab'] img { display: block; }
    :global(.stage.big) [role='tab'][aria-selected='false'] span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @container (max-width: 375px) {
    [role='tab'] img { display: block; }
    [role='tab'][aria-selected='false'] span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @container (max-width: 375px) { .sky span { display: none; } }
  @media (forced-colors: active) { [role='tab'][aria-selected='true'] { border-color: Highlight; } }
</style>
