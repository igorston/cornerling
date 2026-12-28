<script lang="ts">
  import { artUrl } from '../art/textures';
  import type { Need } from '../core/pet';
  import { REQS, type Req } from '../core/requests';
  import { fit, TXT } from '../data/strings';
  import { prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const needs: [Need, string][] = [['food', 'feed'], ['water', 'water'], ['energy', 'sleep'], ['fun', 'play']];
  const name = (r: Req) => (r === 'sleep' && ui.asleep ? TXT.wake : TXT.req[r]);
  const note = (r: Req) => (ui.hurt[r] > 0 ? TXT.healing : ui.queue === r ? TXT.queued : '');
  let tip = $state('');
  const show = (s: string) => ({ onpointerenter: () => (tip = s), onpointerleave: () => (tip = ''), onfocus: (e: FocusEvent) => { if ((e.target as HTMLElement).matches(':focus-visible')) tip = s; }, onblur: () => (tip = '') });
  const s = $derived(Math.round(ui.spirit));
  const key = (n: string) => (prefs.keys ? ` (${n})` : '');
</script>

<div class="bar" class:open={ui.open} role="toolbar" aria-label={TXT.toolbar}>
  {#if tip}<span class="tip" aria-hidden="true">{tip}</span>{/if}
  {#each REQS as r, i (r)}
    {@const label = name(r)}
    {@const extra = note(r)}
    <button
      type="button" data-req={r} class:on={ui.serving === r || (r === 'sleep' && ui.asleep)} class:queued={ui.queue === r} class:hurt={ui.hurt[r] > 0}
      style:--hurt={ui.hurt[r]} aria-label={extra ? `${label}, ${extra}` : label} aria-disabled={ui.hurt[r] > 0}
      {...show(label + key(String(i + 1)) + (extra ? `: ${extra}` : ''))} onclick={() => act.ask(r)}
    >
      <img src={artUrl(`icon/${r}`)} alt="" />
      {#if ui.hurt[r] > 0}<span class="mark" style:background-image={`url(${artUrl(`hurt/${ui.breath}`)})`}></span>{/if}
    </button>
  {/each}
  <button
    type="button" class:on={ui.focusFor !== null} aria-pressed={ui.focusFor !== null} aria-label={TXT.focus.button}
    {...show((ui.focusFor === null ? TXT.focus.begin : `${TXT.focus.since(ui.focusFor)} ${TXT.focus.stop}`) + key('6'))} onclick={() => act.focus(ui.focusFor === null)}
  >
    <img src={artUrl('icon/focus')} alt="" />
  </button>

  <div class="needs">
    {#each needs as [k, icon] (k)}
      {@const v = Math.round(ui.needs[k])}
      {@const low = v < 35}
      <div class="need" class:low title={`${TXT.needs[k]}: ${v}%`} role="meter" aria-label={TXT.needs[k]} aria-valuenow={v} aria-valuemin="0" aria-valuemax="100" aria-valuetext={`${v}%${low ? `, ${TXT.low}` : ''}`}>
        <img src={artUrl(`icon/${icon}`)} alt="" /><i><b style:width={`${v}%`}></b></i><em>{low ? '!' : ''}</em>
      </div>
    {/each}
    <div class="need spirit" class:low={s < 35} class:mid={s >= 35 && s < 60} title={`${TXT.spirit}: ${s}%, ${fit(TXT.mood[ui.mood], ui.sex)}`} role="meter" aria-label={TXT.spirit} aria-valuenow={s} aria-valuemin="0" aria-valuemax="100" aria-valuetext={`${s}%, ${fit(TXT.mood[ui.mood], ui.sex)}`}>
      <img src={artUrl(`icon/${s < 35 ? 'spirit-low' : s < 60 ? 'spirit-mid' : 'spirit'}`)} alt="" /><i><b style:width={`${s}%`}></b></i>
    </div>
  </div>
  <span class="coins" title={TXT.coins}><img src={artUrl('thing/coin')} alt={TXT.coins} />{ui.coins}</span>
  <button type="button" data-menu aria-haspopup="menu" aria-expanded={ui.menu} aria-label={TXT.menu} {...show(TXT.menu + key('M'))} onclick={() => (ui.menu = !ui.menu)}>
    <img src={artUrl('icon/menu')} alt="" />
  </button>
</div>

<style>
  .bar { position: absolute; inset: auto 0 0; display: flex; align-items: center; gap: 3px; padding: 4px 6px; background: #1a1c2c; color: #f4f4f4; font-weight: 600; transform: translateY(100%); opacity: 0; transition: transform 0.2s, opacity 0.2s; cursor: default; }
  .bar.open, .bar:has(:focus-visible) { transform: none; opacity: 1; }
  .tip { position: absolute; left: 6px; bottom: calc(100% + 3px); padding: 3px 7px; background: #1a1c2c; border-radius: 3px; line-height: 1.3; pointer-events: none; white-space: nowrap; }
  button { position: relative; flex: none; width: var(--btn); height: var(--btn); padding: 0; display: grid; place-items: center; background: #333c57; border: 0; border-radius: 4px; cursor: pointer; }
  button:hover { background: #566c86; }
  button:focus-visible { outline: 2px solid #ffcd75; outline-offset: 1px; }
  button.on { background: #3b5dc9; box-shadow: inset 0 0 0 2px #ffcd75; }
  button.queued::after { content: ''; position: absolute; right: 2px; top: 2px; width: 8px; height: 8px; background: #ffcd75; border: 2px solid #1a1c2c; border-radius: 50%; }
  img { image-rendering: pixelated; display: block; }
  button img { width: calc(var(--btn) * 0.7); height: calc(var(--btn) * 0.7); }
  .hurt { cursor: not-allowed; }
  .hurt img { filter: grayscale(var(--hurt)) brightness(calc(1 - 0.55 * var(--hurt))); transition: filter 0.4s linear; }
  /* A marca some de cima para baixo enquanto clareia: o botão se recupera à vista. */
  .mark { position: absolute; inset: 0; background-size: 100% 100%; image-rendering: pixelated; border-radius: 4px; opacity: calc(0.25 + 0.75 * var(--hurt)); clip-path: inset(calc((1 - var(--hurt)) * 100%) 0 0); transition: clip-path 0.4s linear, opacity 0.4s linear; }
  .needs { flex: 1; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px 4px; min-width: 0; margin-left: 4px; }
  .need { display: flex; align-items: center; gap: 3px; min-width: 0; }
  .need img { width: 13px; height: 13px; }
  .need i { flex: 1; height: 8px; min-width: 10px; background: #566c86; border-radius: 2px; overflow: hidden; }
  .need b { display: block; height: 100%; background: #a7f070; transition: width 0.4s; }
  .need em { width: 5px; color: #ffcd75; font-style: normal; font-weight: 800; line-height: 1; }
  /* O humor ocupa a terceira coluna, nas duas linhas, com a carinha maior. */
  .spirit { grid-column: 3; grid-row: 1 / span 2; }
  .spirit img { width: 18px; height: 18px; }
  .spirit i { height: 10px; }
  .spirit b { background: #38b764; }
  .spirit.mid b { background: #ffcd75; }
  .low b { background: repeating-linear-gradient(45deg, #ffcd75 0 3px, #ef7d57 3px 6px); }
  .coins { display: flex; align-items: center; gap: 3px; margin-right: 3px; font-variant-numeric: tabular-nums; }
  .coins img { width: 14px; height: 14px; }
  @container (max-width: 385px) { .coins { display: none; } }
  @container (max-width: 345px) { .needs { grid-template-columns: 1fr; gap: 1px; } .need i { height: 5px; } .need img { width: 8px; height: 8px; } }
  @container (max-width: 290px) { .needs { display: none; } .bar { gap: 2px; padding: 4px 2px; justify-content: center; } }
  @media (forced-colors: active) {
    button { border: 1px solid ButtonText; }
    button.on { outline: 3px solid Highlight; }
    .need i { border: 1px solid CanvasText; forced-color-adjust: none; }
  }
</style>
