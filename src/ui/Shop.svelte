<script lang="ts">
  import { artDef, itemArt, itemTint } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { isNook, isTreat, ITEMS, type Item } from '../core/shop';
  import { season } from '../data/calendar';
  import { fit, TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const now = season(new Date());
  const kinds: { name: string; note: string; of: (i: Item) => boolean }[] = [
    { name: TXT.shop.treats, note: TXT.shop.treatsNote, of: isTreat },
    { name: TXT.shop.wear, note: TXT.shop.wearNote, of: (i) => !!i.slot },
    { name: TXT.shop.home, note: TXT.shop.homeNote, of: (i) => !!i.spot && !isNook(i) },
    { name: TXT.shop.nook, note: TXT.shop.nookNote, of: isNook },
  ];
  let at = $state(0);
  const kind = $derived(kinds[at]);
  // Os de época só aparecem na época, ou se a casa já tiver.
  const list = $derived((ui.rev, ITEMS.filter((i) => kind.of(i) && (!i.season || i.season === now || act.pet.owns(i.id))).map((i) => ({
    i, owned: act.pet.owns(i.id), used: act.pet.inUse(i.id), lack: i.price - act.pet.coins, locked: act.pet.locked(i.id),
    // A moradia tem o nome e a arte de cada espécie.
    name: i.level ? act.pet.sp.dens[i.level - 1].name : TXT.items[i.id], art: itemArt(i, act.pet.sp.id),
  }))));
  let message = $state('');
  function press({ i, owned, lack, locked, name }: { i: Item; owned: boolean; lack: number; locked: boolean; name: string }) {
    message = '';
    if (owned) act.pet.use(i.id);
    else if (locked) { message = TXT.shop.lockedNote; return; }
    else if (lack > 0) { message = `${TXT.treated.short} ${TXT.short(lack)}.`; return; }
    else if (isTreat(i)) {
      const r = act.treat(i.id);
      if (r === 'ok') ui.screen = null; else message = fit(TXT.treated[r], act.pet.life.sex);
      return;
    } else { act.pet.buy(i.id); message = TXT.bought(name); }
    act.changed();
  }
</script>

<div class="top">
  <div class="kinds" role="group" aria-label={TXT.screens.shop}>
    {#each kinds as k, i (k.name)}<button type="button" class="btn quiet" class:on={at === i} aria-pressed={at === i} onclick={() => { at = i; message = ''; }}>{k.name}</button>{/each}
  </div>
  <span class="purse"><img src={artUrl('thing/coin')} alt={TXT.coins} /> {ui.coins}</span>
</div>
<p class="note" class:news={!!message} role="status">{message || fit(kind.note, act.pet.life.sex)}</p>
<ul class:roomy={at === 2 || at === 3}>
  {#each list as x (x.i.id)}
    {@const poor = !x.owned && (x.locked || x.lack > 0)}
    <li>
      <button type="button" class="btn quiet tile" class:used={x.used} class:poor aria-disabled={poor} onclick={() => press(x)}>
        {#if x.used}<span class="tag">{TXT.inUse}</span>{:else if x.i.season}<span class="tag season">{TXT.season[x.i.season]}</span>{:else if x.i.spot}<span class="tag place">{TXT.shop.spots[x.i.spot]}{x.i.level ? ` ${x.i.level}` : ''}</span>{/if}
        <span class="pic"><img src={artUrl(x.art, itemTint(x.i))} alt="" style:width={`${Math.min(52, artDef(x.art).w * 2)}px`} /></span>
        <span class="name">{x.name}</span>
        {#if x.owned}<span class="do">{x.used ? TXT.takeOff : x.i.spot ? TXT.place : TXT.wear}</span>
        {:else if x.locked}<span class="do lack">{TXT.shop.locked}</span>
        {:else if x.lack > 0}<span class="do lack">{TXT.short(x.lack)}</span><span class="sr"> {TXT.coins}</span>
        {:else}<span class="sr">{isTreat(x.i) ? TXT.give(x.i.price) : TXT.buy(x.i.price)}</span><span class="do price" aria-hidden="true"><img src={artUrl('thing/coin')} alt="" />{x.i.price}</span>{/if}
      </button>
    </li>
  {/each}
</ul>
<p class="note earn">{fit(TXT.shop.earn, act.pet.life.sex)}</p>

<style>
  .top { position: sticky; top: -8px; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 10px; margin: -8px -12px 0; padding: 5px 10px 3px; background: #1a1c2c; }
  .kinds { display: flex; flex-wrap: wrap; gap: 4px; }
  .kinds .btn { padding-inline: 6px; }
  .kinds .on { --face: #3b5dc9; --lit: #41a6f6; --rim: #ffcd75; }
  .purse { display: flex; align-items: center; gap: 6px; font: var(--px)/1.25 var(--pix); color: #ffcd75; }
  .purse img { width: var(--px); height: var(--px); }
  .note { margin: 0 0 4px; line-height: 1.25; color: #94b0c2; }
  .note.news { color: #ffcd75; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--fs) * 6.8), 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
  li { display: grid; }
  .tile { display: grid; grid-template-rows: 32px 1fr auto; justify-items: center; gap: 1px; padding: 4px 3px 3px; }
  .tile:active { padding: 6px 3px 1px; }
  .pic { display: grid; place-items: center; height: 32px; }
  img { image-rendering: pixelated; max-height: 32px; object-fit: contain; }
  .name { font: 600 var(--fs)/1.2 system-ui, sans-serif; }
  .do { display: flex; align-items: center; gap: 4px; color: #73eff7; }
  .do img { width: calc(var(--px) * 0.875); height: calc(var(--px) * 0.875); }
  .price { color: #ffcd75; }
  .lack { color: #94b0c2; }
  .poor .pic { filter: grayscale(0.8) brightness(0.75); }
  .used { --rim: #a7f070; }
  .tag { position: absolute; left: 0; top: 2px; padding: 0 4px; font: 600 11px/14px system-ui, sans-serif; color: #1a1c2c; background: #a7f070; z-index: 1; }
  .season { background: #ffcd75; }
  .place { color: #f4f4f4; background: #29366f; }
  /* A etiqueta do lugar fica acima do desenho, sem cobri-lo. */
  .roomy .tile { padding-top: 17px; }
  .roomy .tag { left: 0; right: 0; top: 0; text-align: center; }
  .earn { margin: 10px 0 0; }
  @container (min-width: 640px) { .top { top: -14px; margin: -14px -20px 0; padding: 10px 18px 6px; } .tag { font-size: 14px; line-height: 18px; } }
  @media (forced-colors: active) { .kinds .on, .used { outline: 3px solid Highlight; outline-offset: -3px; } }
</style>
