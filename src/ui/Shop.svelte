<script lang="ts">
  import { artDef, itemArt } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { isTreat, ITEMS, type Item } from '../core/shop';
  import { season } from '../data/calendar';
  import { fit, TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const now = season(new Date());
  const kinds: [string, string, (i: Item) => boolean][] = [
    [TXT.shop.treats, TXT.shop.treatsNote, isTreat],
    [TXT.shop.wear, fit(TXT.shop.wearNote, act.pet.life.sex), (i) => !!i.slot],
    [TXT.shop.home, TXT.shop.homeNote, (i) => !!i.spot],
  ];
  // Os de época só aparecem na época, ou se a casa já tiver.
  const list = $derived((ui.rev, ITEMS.filter((i) => !i.season || i.season === now || act.pet.owns(i.id)).map((i) => ({
    i, owned: act.pet.owns(i.id), used: act.pet.inUse(i.id), lack: i.price - act.pet.coins,
  }))));
  let message = $state('');
  function press({ i, owned, lack }: { i: Item; owned: boolean; lack: number }) {
    message = '';
    if (owned) act.pet.use(i.id);
    else if (lack > 0) return;
    else if (isTreat(i)) {
      const r = act.treat(i.id);
      if (r === 'ok') ui.screen = null; else message = fit(TXT.treated[r], act.pet.life.sex);
      return;
    } else act.pet.buy(i.id);
    act.changed();
  }
</script>

<p class="purse"><img src={artUrl('thing/coin')} alt={TXT.coins} /> {ui.coins} <span role="status">{message}</span></p>
{#each kinds as [title, note, of] (title)}
  <h3>{title}</h3>
  <p class="note">{note}</p>
  <ul>
    {#each list.filter((x) => of(x.i)) as x (x.i.id)}
      <li>
        <span class="pic"><img src={artUrl(itemArt(x.i))} alt="" style:width={`${Math.min(50, artDef(itemArt(x.i)).w * 2)}px`} /></span>
        <span>{TXT.items[x.i.id]}{#if x.i.season}<small>{TXT.season[x.i.season]}</small>{/if}</span>
        <button type="button" aria-disabled={!x.owned && x.lack > 0} aria-pressed={x.owned ? x.used : undefined} onclick={() => press(x)}>
          {x.owned ? (x.used ? TXT.takeOff : x.i.spot ? TXT.place : TXT.wear) : x.lack > 0 ? TXT.short(x.lack) : isTreat(x.i) ? TXT.give(x.i.price) : TXT.buy(x.i.price)}<span class="sr"> {TXT.items[x.i.id]}</span>
        </button>
      </li>
    {/each}
  </ul>
{/each}

<style>
  .purse { position: sticky; top: -8px; z-index: 1; display: flex; align-items: center; gap: 5px; margin: -8px -12px 4px; padding: 6px 12px; background: #1a1c2c; font-weight: 700; }
  .purse span { margin-left: 8px; font-weight: 400; color: #ffcd75; }
  h3 { margin: 10px 0 0; font-size: 1em; color: #ffcd75; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: 60px 1fr auto; align-items: center; gap: 8px; min-height: 40px; border-top: 1px solid #333c57; }
  .pic { display: grid; place-items: center; }
  img { image-rendering: pixelated; max-height: 36px; object-fit: contain; }
  small { display: block; color: #ffcd75; font-size: 1em; }
  .note { color: #94b0c2; margin: 0 0 4px; }
</style>
