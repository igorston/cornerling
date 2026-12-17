<script lang="ts">
  import { artDef } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { ITEMS } from '../core/shop';
  import { season } from '../data/calendar';
  import { TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const now = season(new Date());
  // Os de época só aparecem na época, ou se a casa já tiver.
  const list = $derived((ui.rev, ITEMS.filter((i) => !i.season || i.season === now || act.pet.owns(i.id)).map((i) => ({
    ...i, owned: act.pet.owns(i.id), worn: act.pet.worn[i.slot] === i.id, lack: i.price - act.pet.coins,
  }))));
  function press(id: string, owned: boolean, lack: number) {
    if (owned) act.pet.wear(id);
    else if (lack > 0 || !act.pet.buy(id)) return;
    act.changed();
  }
</script>

<p class="purse"><img src={artUrl('thing/coin')} alt={TXT.coins} /> {ui.coins}</p>
<ul>
  {#each list as i (i.id)}
    <li>
      <span class="pic"><img src={artUrl(`item/${i.id}`)} alt="" style:width={`${artDef(`item/${i.id}`).w * 2}px`} /></span>
      <span>{TXT.items[i.id]}{#if i.season}<small>{TXT.season[i.season]}</small>{/if}</span>
      <button type="button" aria-disabled={!i.owned && i.lack > 0} aria-pressed={i.owned ? i.worn : undefined} onclick={() => press(i.id, i.owned, i.lack)}>
        {i.owned ? (i.worn ? TXT.takeOff : TXT.wear) : i.lack > 0 ? TXT.short(i.lack) : TXT.buy(i.price)}<span class="sr"> {TXT.items[i.id]}</span>
      </button>
    </li>
  {/each}
</ul>
<p class="note">{TXT.shopNote}</p>

<style>
  .purse { display: flex; align-items: center; gap: 5px; margin: 0 0 4px; font-weight: 700; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: 60px 1fr auto; align-items: center; gap: 8px; min-height: 40px; border-top: 1px solid #333c57; }
  .pic { display: grid; place-items: center; }
  img { image-rendering: pixelated; max-height: 36px; object-fit: contain; }
  small { display: block; color: #ffcd75; font-size: 1em; }
  .note { color: #94b0c2; margin: 8px 0 0; }
</style>
