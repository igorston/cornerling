<script lang="ts">
  import { artUrl } from '../art/textures';
  import type { Need } from '../core/pet';
  import { REQS, type Req } from '../core/requests';
  import { BAL } from '../data/balance';
  import { fit, TXT } from '../data/strings';
  import { prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  /** Cada necessidade mora no botão que cuida dela. */
  const need: Partial<Record<Req, Need>> = { feed: 'food', water: 'water', play: 'fun', sleep: 'energy' };
  const name = (r: Req) => (r === 'sleep' && ui.asleep ? TXT.wake : TXT.req[r]);
  const note = (r: Req) => (ui.hurt[r] > 0 ? TXT.healing : ui.queue === r ? TXT.queued : '');
  const key = (n: string) => (prefs.keys ? ` (${n})` : '');
  const s = $derived(Math.round(ui.spirit));
  const word = $derived(fit(TXT.mood[ui.mood], ui.sex));
  const level = (r: Req) => { const k = need[r]; return k ? `: ${TXT.needs[k].toLowerCase()} ${Math.round(ui.needs[k])}%` : ''; };

  // A legenda aparece logo acima do que está sob o ponteiro ou com o foco, e Esc a fecha.
  let tip = $state<{ text: () => string; side: string } | null>(null);
  function show(el: HTMLElement, text: () => string) {
    const bar = el.closest('.bar')!.getBoundingClientRect(), r = el.getBoundingClientRect(), left = r.left - bar.left;
    tip = { text, side: left < bar.width / 2 ? `left:${Math.max(6, left)}px` : `right:${Math.max(6, bar.right - r.right)}px` };
  }
  const hint = (text: () => string) => ({
    onpointerenter: (e: PointerEvent) => show(e.currentTarget as HTMLElement, text), onpointerleave: () => (tip = null),
    onfocus: (e: FocusEvent) => { const el = e.currentTarget as HTMLElement; if (el.matches(':focus-visible')) show(el, text); }, onblur: () => (tip = null),
  });
</script>

<div class="bar" class:open={ui.open} role="group" aria-label={TXT.toolbar}>
  {#if tip}<span class="tip frame" style={tip.side} aria-hidden="true">{tip.text()}</span>{/if}
  {#each REQS as r, i (r)}
    {@const extra = note(r)}
    {@const k = need[r]}
    {@const v = k ? Math.round(ui.needs[k]) : 0}
    {@const low = !!k && v < BAL.low[k]}
    <div class="slot" class:low>
      <button
        type="button" class="btn quiet" class:on={ui.serving === r || (r === 'sleep' && ui.asleep)} class:hurt={ui.hurt[r] > 0} class:tall={!k}
        data-req={r} style:--hurt={ui.hurt[r]} aria-label={extra ? `${name(r)}, ${extra}` : name(r)} aria-disabled={ui.hurt[r] > 0}
        {...hint(() => name(r) + key(String(i + 1)) + (note(r) ? `, ${note(r)}` : '') + level(r))} onclick={() => act.ask(r)}
      >
        <img src={artUrl(`icon/${r}`)} alt="" />
        {#if ui.hurt[r] > 0}<span class="mark" style:background-image={`url(${artUrl(`hurt/${ui.breath}`)})`}></span>{/if}
      </button>
      {#if k}
        <i class="gauge" class:low role="meter" aria-label={TXT.needs[k]} aria-valuenow={v} aria-valuemin="0" aria-valuemax="100" aria-valuetext={`${v}%${low ? `, ${TXT.low}` : ''}`}><b style:width={`${v}%`}></b></i>
      {/if}
      {#if ui.queue === r}<span class="badge">...</span>{:else if low}<img class="warn" src={artUrl('icon/alert')} alt="" />{/if}
    </div>
  {/each}
  <button
    type="button" class="btn quiet tall" class:on={ui.focusFor !== null} aria-pressed={ui.focusFor !== null} aria-label={TXT.focus.button}
    {...hint(() => (ui.focusFor === null ? TXT.focus.begin : `${TXT.focus.since(ui.focusFor)} ${TXT.focus.stop}`) + key('6'))} onclick={() => act.focus(ui.focusFor === null)}
  >
    <img src={artUrl('icon/focus')} alt="" />
  </button>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="hud" onpointerenter={(e) => show(e.currentTarget, () => `${TXT.spirit}: ${word}, ${s}%`)} onpointerleave={() => (tip = null)}>
    <img class="face" src={artUrl(`icon/${s < 35 ? 'spirit-low' : s < 60 ? 'spirit-mid' : 'spirit'}`)} alt="" />
    <span class="word" aria-hidden="true">{word}</span>
    <i class="gauge spirit" class:low={s < 35} class:mid={s >= 35 && s < 60} role="meter" aria-label={TXT.spirit} aria-valuenow={s} aria-valuemin="0" aria-valuemax="100" aria-valuetext={`${s}%, ${word}`}><b style:width={`${s}%`}></b></i>
    <span class="coins"><img src={artUrl('thing/coin')} alt={TXT.coins} />{ui.coins}</span>
  </div>
  <button type="button" class="btn quiet tall" data-menu aria-haspopup="menu" aria-expanded={ui.menu} aria-label={TXT.menu} {...hint(() => TXT.menu + key('M'))} onclick={() => (ui.menu = !ui.menu)}>
    <img src={artUrl('icon/menu')} alt="" />
  </button>
</div>
<svelte:window onkeydown={(e) => { if (e.key === 'Escape') tip = null; }} />

<style>
  .bar { position: absolute; inset: auto 0 0; display: flex; align-items: center; gap: 2px; padding: 4px 4px 3px; background: #1a1c2c; border-top: 2px solid #566c86; transform: translateY(100%); opacity: 0; transition: transform 0.2s, opacity 0.2s; cursor: default; }
  .bar.open, .bar:has(:focus-visible) { transform: none; opacity: 1; }
  .tip { position: absolute; bottom: calc(100% + 6px); max-width: calc(100% - 12px); padding: 2px 8px; font: var(--px)/1.3 var(--pix); pointer-events: none; z-index: 2; }
  .slot { position: relative; flex: none; }
  img { image-rendering: pixelated; display: block; }
  .btn { flex: none; width: var(--btn); height: calc(var(--btn) + 4px); padding: 0; display: grid; justify-items: center; align-content: start; }
  .btn:active { padding: 2px 0 0; }
  .btn > img { width: calc(var(--btn) * 0.66); height: calc(var(--btn) * 0.66); margin-top: 4px; }
  .btn.tall { align-content: center; }
  .btn.tall > img { margin: 0; }
  .btn.on { --face: #3b5dc9; --lit: #41a6f6; --rim: #ffcd75; }
  .low .btn:not(:hover, :focus-visible) { --rim: #ffcd75; }

  .gauge { display: block; height: 7px; background: #0b0c16; border: 1px solid #94b0c2; overflow: hidden; }
  .gauge b { display: block; height: 100%; background: linear-gradient(#a7f070 50%, #38b764 50%); transition: width 0.4s; }
  /* Baixo não é só outra cor: a barra ganha listras, e o botão, um sinal. */
  .gauge.low b { background: repeating-linear-gradient(90deg, #ffcd75 0 2px, #ef7d57 2px 4px); }
  .gauge.mid b { background: linear-gradient(#ffcd75 50%, #ef7d57 50%); }
  .slot .gauge { position: absolute; left: 6px; right: 6px; bottom: 6px; pointer-events: none; }
  .warn { position: absolute; right: -2px; top: -3px; width: 16px; height: 16px; pointer-events: none; }
  .badge { position: absolute; right: 1px; top: 0; padding: 0 2px 0 3px; background: #ffcd75; color: #1a1c2c; font: 16px/11px var(--pix); height: 14px; pointer-events: none; }

  .hurt { cursor: not-allowed; }
  .hurt > img { filter: grayscale(var(--hurt)) brightness(calc(1 - 0.55 * var(--hurt))); transition: filter 0.4s linear; }
  /* A marca some de cima para baixo enquanto clareia: o botão se recupera à vista. */
  .mark { position: absolute; inset: 0; background-size: 100% 100%; image-rendering: pixelated; opacity: calc(0.25 + 0.75 * var(--hurt)); clip-path: inset(calc((1 - var(--hurt)) * 100%) 0 0); transition: clip-path 0.4s linear, opacity 0.4s linear; }

  .hud { flex: 1; min-width: 0; display: grid; grid-template: 'face word word' auto 'bar bar coins' auto / auto minmax(0, 1fr) auto; align-items: center; gap: 2px 5px; padding: 0 6px; font: var(--px)/1.1 var(--pix); }
  .face { grid-area: face; width: var(--px); height: var(--px); }
  .word { grid-area: word; overflow: hidden; white-space: nowrap; text-overflow: clip; }
  .spirit { grid-area: bar; height: 10px; }
  .coins { grid-area: coins; display: flex; align-items: center; gap: 4px; color: #ffcd75; }
  .coins img { width: calc(var(--px) * 0.875); height: calc(var(--px) * 0.875); }
  /* Sem lugar para a palavra, a carinha divide a linha com a barra. */
  @container (max-width: 400px) { .hud { grid-template: 'face bar' auto 'coins coins' auto / auto minmax(0, 1fr); } .word { display: none; } }
  @container (max-width: 330px) { .coins { display: none; } .hud { grid-template: 'bar' auto / 1fr; padding: 0 2px; } .face { display: none; } .bar { padding-inline: 1px; gap: 0; } }
  @container (max-width: 290px) { .hud { display: none; } .bar { justify-content: center; } }
  :global(.stage.big) .word { display: none; }
  :global(.stage.big) .hud { grid-template: 'face bar' auto 'coins coins' auto / auto minmax(0, 1fr); padding: 0 3px; }
  @container (max-width: 400px) { :global(.stage.big) .btn { width: 34px; } :global(.stage.big) .btn > img { width: 24px; height: 24px; } }
  @container (min-width: 640px) {
    :global(.stage) .hud { grid-template: 'face word word' auto 'bar bar coins' auto / auto minmax(0, 1fr) auto; padding: 0 12px; }
    :global(.stage) .word { display: block; }
    .bar { gap: 4px; padding: 6px 6px 5px; }
    .gauge, .slot .gauge { height: 9px; }
    .spirit { height: 14px; }
  }
  @media (forced-colors: active) {
    .btn.on { outline: 3px solid Highlight; }
    .gauge { border-color: CanvasText; forced-color-adjust: none; }
    .badge { forced-color-adjust: none; }
  }
</style>
