<script lang="ts">
  import { onDestroy } from 'svelte';
  import { itemArt } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { coat, type Rare, type Sex } from '../core/life';
  import { itemById } from '../core/shop';
  import { pagesOf, stampsOf, type Moment, type Page } from '../core/stamps';
  import type { Climate } from '../species/species';
  import { fit, TXT } from '../data/strings';
  import { prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const T = TXT.stamps, sp = act.pet.sp, mine = coat(sp, act.pet.life);
  const pet = $derived((ui.rev, act.pet));
  const day = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');
  const who = (gen: number) => pet.album.find((r) => r.gen === gen)?.name || TXT.gen(gen);
  const sexOf = (gen: number) => pet.album.find((r) => r.gen === gen)?.sex ?? null;
  /** Variação (se houver mais de uma), sexo (se houver) e temperamento. */
  const about = (element: string, temper: string, sex: Sex, rare: Rare = null) =>
    fit([...(Object.keys(sp.variants).length > 1 ? [sp.variants[element].name] : []), ...(rare ? [TXT.rares[rare]] : []), ...(sex ? [TXT.sexes[sex]] : []), sp.tempers[temper].name].join(', '), sex);

  // As que chegaram desde a última visita ao álbum levam a marca de nova, até sair daqui.
  const seenAt = act.pet.stampsSeen;
  onDestroy(() => { act.pet.stampsSeen = act.pet.now; queueMicrotask(() => act.changed()); });

  const pages = $derived((ui.rev, ['family', ...pagesOf(sp, prefs.life === 'forever', act.pet.stamps)] as ('family' | Page)[]));
  let at = $state(0);
  let chosen = $state('');
  let grid = $state<HTMLElement>();
  const page = $derived(pages[at] ?? 'family');
  const idsOf = (p: Page) => stampsOf(sp, p, prefs.life === 'forever', act.pet.stamps);
  const ids = $derived((ui.rev, page === 'family' ? [] : idsOf(page)));
  const have = (id: string) => id in act.pet.stamps;
  const every = $derived((ui.rev, pages.flatMap((p) => (p === 'family' ? [] : idsOf(p)))));
  const x = $derived(ids.includes(chosen) ? chosen : ids[0]);
  const name = (p: 'family' | Page) => (p === 'family' ? T.family : T.pages[p]);
  const big = (s: string) => s[0].toUpperCase() + s.slice(1);

  /** Nome, dica e desenho de cada figurinha. */
  function look(id: string): { name: string; hint: string; art: string } {
    const [kind, rest] = [id.slice(0, id.indexOf(':')) as Page, id.slice(id.indexOf(':') + 1)];
    if (kind === 'ways') {
      const [what, key] = [rest.slice(0, rest.indexOf('-')), rest.slice(rest.indexOf('-') + 1)];
      if (what === 'rare') return { name: big(fit(TXT.rares[key as 'albino' | 'shiny'], act.pet.life.sex)), hint: T.hints.rare, art: artUrl(`${sp.id}/baby/head-happy`, coat(sp, { element: sp.first.element, rare: key as 'albino' | 'shiny' })) };
      return what === 'element' ? { name: sp.variants[key].name, hint: T.hints.element, art: artUrl(`${sp.id}/baby/head`, `${sp.id}:${key}`) }
        : { name: big(fit(sp.tempers[key].name, act.pet.life.sex)), hint: T.hints.temper, art: artUrl(`${sp.id}/teen/${sp.tempers[key].face}`, mine) };
    }
    if (kind === 'sky' && T.seasons[rest]) return { name: T.seasons[rest][0], hint: T.seasons[rest][1], art: artUrl(`stamp/sky-${rest}`) };
    if (kind === 'sky') return { name: big(rest === 'rainbow' ? T.rainbow : TXT.card.climates[rest as Climate]), hint: rest === 'rainbow' ? T.hints.rainbow : rest === 'spring' ? T.hints.spring : T.hints.sky, art: artUrl(`stamp/sky-${rest}`) };
    if (kind === 'places') return { name: big(sp.places[Number(rest)]), hint: T.hints.places, art: artUrl('stamp/card') };
    if (kind === 'toys' || kind === 'rooms') return { name: TXT.items[rest], hint: T.hints[kind], art: artUrl(itemArt(itemById(rest)!, sp.id)) };
    const m = rest as Moment, night = { fire: 'thing/fire-1', crystal: 'thing/crystal-3', glow: 'thing/shroom' }[act.pet.variant.night ?? 'fire'];
    const art: Record<Moment, string> = {
      born: `${sp.id}/egg-cracked`, teen: `${sp.id}/teen/head-happy`, adult: `${sp.id}/adult/head-happy`, held: 'icon/pet', fly: 'thing/cloud-light', bath: 'icon/water', hunt: 'thing/mouse-1', graze: 'thing/grass', bone: 'thing/bone', visit: `${sp.id}/adult/head`, play: 'thing/ball', nap: `${sp.id}/adult/head-closed`,
      focus: 'thing/book', light: night, ritual: 'stamp/ritual', treasure: 'thing/hoard-5', den: `${sp.id}/den-3`, egg: `${sp.id}/egg`, nest: `${sp.id}/egg`, goodbye: 'stamp/goodbye',
    };
    return { name: fit(T.moments[m][0], act.pet.life.sex), hint: T.moments[m][1], art: artUrl(art[m], art[m].startsWith(`${sp.id}/`) && !art[m].includes('/den') ? (art[m].includes('/egg') ? `${sp.id}:${act.pet.life.element}` : mine) : '') };
  }
  const now = $derived((ui.rev, x ? { ...look(x), id: x, got: have(x) } : null));

  /** Paisagens são retângulos: a sombra delas não diz nada, e um ponto de interrogação diz. */
  const flat = (id: string) => id.startsWith('sky:') || id.startsWith('places:') || id === 'moments:ritual' || id === 'moments:goodbye';
  function turn(by: number) { at = (at + by + pages.length) % pages.length; chosen = ''; }
  /** As setas andam pelas figurinhas, para os lados e entre as fileiras. */
  function keys(e: KeyboardEvent) {
    const all = [...grid!.querySelectorAll<HTMLElement>('[role=radio]')], from = ids.indexOf(x), cols = all.filter((b) => b.offsetTop === all[0].offsetTop).length;
    const to = { ArrowRight: from + 1, ArrowLeft: from - 1, ArrowDown: from + cols, ArrowUp: from - cols, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (!all[to]) return;
    chosen = ids[to];
    all[to].focus();
  }
</script>

<div class="album">
  <div class="turn">
    <button type="button" class="btn quiet" aria-label={T.back} title={T.back} onclick={() => turn(-1)}><i class="arrow left" aria-hidden="true"></i></button>
    <h2 id="page" aria-live="polite">{name(page)}{#if ids.length}{' '}<span class="count" class:full={ids.every(have)}>{ids.filter(have).length}/{ids.length}</span>{/if}</h2>
    <button type="button" class="btn quiet" aria-label={T.next} title={T.next} onclick={() => turn(1)}><i class="arrow" aria-hidden="true"></i></button>
    <span class="total">{T.total(every.filter(have).length, every.length)}</span>
  </div>
  {#if page === 'family'}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="family" role="region" aria-label={T.family} tabindex="0">
      {#if pet.album.length}
        <ul class="kin">
          {#each pet.album as r (r.gen)}
            <li class="frame"><img src={artUrl(`${sp.id}/adult/head-happy`, coat(sp, r))} alt="" />
              <span><b>{r.name || TXT.noName}</b>{TXT.gen(r.gen)}. {about(r.element, r.temper, r.sex, r.rare)}. {day(r.bornAt)} a {day(r.leftAt)}</span></li>
          {/each}
        </ul>
      {:else}<p>{TXT.lone}</p>{/if}
      {#if pet.cards.length}
        <h3>{TXT.cards}</h3>
        <ul>{#each pet.cards as c, i (i)}<li><time>{day(c.at)}</time> {fit(TXT.seen(who(c.gen), sp.places[c.place % sp.places.length]), sexOf(c.gen))}</li>{/each}</ul>
      {/if}
    </div>
  {:else}
    <div class="spread">
      <!-- svelte-ignore a11y_interactive_supports_focus -->
      <div class="grid" role="radiogroup" aria-labelledby="page" bind:this={grid} onkeydown={keys}>
        {#each ids as id (id)}
          {@const s = look(id)}
          {@const got = (ui.rev, have(id))}
          {@const fresh = got && act.pet.stamps[id] > seenAt}
          <button type="button" role="radio" class="stamp" class:got aria-checked={id === x} aria-label={got ? `${s.name}${fresh ? `, ${T.fresh}` : ''}` : `${T.missing}: ${s.hint}`} tabindex={id === x ? 0 : -1} onclick={() => (chosen = id)}>
            {#if got || !flat(id)}<img src={s.art} alt="" />{:else}<span class="ask" aria-hidden="true">?</span>{/if}{#if fresh}<i class="new" aria-hidden="true"></i>{/if}
          </button>
        {/each}
      </div>
      {#if now}
        <section class="detail frame" aria-label={now.got ? now.name : T.missing}>
          {#if now.got || !flat(now.id)}<img src={now.art} alt="" class:dark={!now.got} />{:else}<span class="ask" aria-hidden="true">?</span>{/if}
          <b>{now.got ? now.name : T.secret}</b>
          <p>{now.got ? T.on(day(act.pet.stamps[now.id])) : now.hint}</p>
        </section>
      {/if}
    </div>
  {/if}
</div>

<style>
  .album { display: flex; flex-direction: column; gap: 5px; height: calc(100% + 12px); min-height: 0; margin: -5px -7px -7px; }
  img { image-rendering: pixelated; object-fit: contain; }
  .turn { display: flex; align-items: center; gap: 6px; }
  .turn .btn { flex: none; display: grid; place-items: center; width: 26px; min-height: 24px; height: 24px; padding: 0; }
  .turn h2 { margin: -5px 0 0; line-height: 20px; }
  .ask { font: var(--px)/1 var(--pix); color: #94b0c2; }
  .count { color: #f4f4f4; }
  .count.full { color: #a7f070; }
  .total { margin-left: auto; color: #94b0c2; white-space: nowrap; }
  /* Setas de virar a página, em degraus de pixel. */
  .arrow { width: 6px; height: 12px; background: #f4f4f4; clip-path: polygon(0 0, 34% 0, 34% 17%, 67% 17%, 67% 33%, 100% 33%, 100% 67%, 67% 67%, 67% 83%, 34% 83%, 34% 100%, 0 100%); }
  .arrow.left { transform: scaleX(-1); }
  .family { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; scrollbar-color: #566c86 #1a1c2c; }
  .family:focus-visible { outline: 2px solid #ffcd75; outline-offset: -2px; }
  .family h3 { margin: 6px 0 2px; font: var(--px)/1.25 var(--pix); color: #ffcd75; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 2px 0; }
  .kin { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22em), 1fr)); gap: 8px; }
  .kin li { display: flex; align-items: center; gap: 10px; margin: 2px; padding: 4px 8px; background: #333c57; }
  .kin img { flex: none; width: 46px; height: 42px; }
  .kin b { display: block; }
  time, p { color: #94b0c2; }
  p { margin: 0; }
  .spread { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 128px; gap: 8px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, 38px); grid-auto-rows: 32px; align-content: start; gap: 3px 4px; padding: 1px; overflow: auto; scrollbar-width: thin; scrollbar-color: #566c86 #1a1c2c; }
  /* A que falta é um espaço vazio com a sombra dela: contorno tracejado, e não só mais escuro. */
  .stamp { position: relative; display: grid; place-items: center; padding: 0; background: #1a1c2c; border: 2px dashed #566c86; cursor: pointer; }
  .stamp.got { background: #333c57; border: 2px solid #94b0c2; }
  .stamp img { width: 30px; height: 24px; }
  .stamp:not(.got) img, .dark { filter: brightness(0) invert(0.32); }
  .stamp:hover { border-color: #f4f4f4; }
  .stamp[aria-checked='true'] { border-color: #ffcd75; box-shadow: 0 0 0 1px #ffcd75; }
  .stamp:focus-visible { outline: 2px solid #f4f4f4; outline-offset: -4px; }
  .new { position: absolute; right: -1px; top: -1px; width: 10px; height: 10px; background: #ffcd75; clip-path: polygon(0 0, 100% 0, 100% 100%); }
  .detail { display: grid; align-content: start; justify-items: start; gap: 2px; margin: 2px; padding: 5px 7px; overflow: auto; line-height: 1.25; scrollbar-width: thin; }
  .detail img { width: 52px; height: 40px; object-position: left; }
  :global(.stage.big) .spread { grid-template-columns: minmax(0, 1fr) 150px; }
  @container (max-width: 400px) { .total { display: none; } .spread { grid-template-columns: minmax(0, 1fr) 112px; } }
  @container (max-width: 639px) { :global(.stage.big) .total { display: none; } }
  @container (min-width: 640px) {
    .album { height: 100%; margin: 0; gap: 12px; }
    .turn .btn { width: 38px; height: 34px; }
    .spread, :global(.stage.big) .spread { grid-template-columns: minmax(0, 1fr) 240px; gap: 16px; }
    .grid { grid-template-columns: repeat(auto-fill, 76px); grid-auto-rows: 66px; gap: 8px; }
    .stamp img { width: 60px; height: 52px; }
    .detail { padding: 14px; gap: 8px; }
    .detail img { width: 104px; height: 80px; }
  }
  @media (forced-colors: active) { .stamp[aria-checked='true'] { outline: 3px solid Highlight; } .arrow { background: ButtonText; } }
</style>
