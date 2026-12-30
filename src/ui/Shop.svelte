<script lang="ts">
  import { artDef, itemArt, itemTint } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { playOf } from '../core/acts/toys';
  import { isNook, isRoom, isTreat, isYard, ITEMS, type Item } from '../core/shop';
  import { season } from '../data/calendar';
  import { fit, TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const now = season(new Date());
  const kinds: { name: string; icon: string; of: (i: Item) => boolean }[] = [
    { name: TXT.shop.treats, icon: 'treat/icecream', of: isTreat },
    { name: TXT.shop.wear, icon: 'item/hat', of: (i) => !!i.slot },
    { name: TXT.shop.home, icon: 'home/tree', of: isYard },
    { name: TXT.shop.room, icon: 'home/hearth', of: isRoom },
    { name: TXT.shop.nook, icon: `${act.pet.sp.id}/den-1`, of: isNook },
  ];
  let at = $state(0);
  let chosen = $state('');
  let message = $state('');
  let shelf = $state<HTMLElement>();
  // Os de época só aparecem na época, ou se a casa já tiver.
  const list = $derived((ui.rev, ITEMS.filter((i) => kinds[at].of(i) && (!i.season || i.season === now || act.pet.owns(i.id))).map((i) => ({
    i, owned: act.pet.owns(i.id), used: act.pet.inUse(i.id), lack: i.price - act.pet.coins, locked: act.pet.locked(i.id),
    // Está na cena, dá para ter mais uma cópia, e dá para pagar.
    again: act.pet.inUse(i.id) && act.pet.more(i.id) && act.pet.coins >= act.pet.priceOf(i.id) ? act.pet.priceOf(i.id) : 0,
    // A moradia tem o nome e a arte de cada espécie.
    name: i.level ? act.pet.sp.dens[i.level - 1].name : TXT.items[i.id], art: artUrl(itemArt(i, act.pet.sp.id), itemTint(i)),
  }))));
  /** Peças compridas mostram só um pedaço, maior, em vez de um fiapo. */
  const crop = (i: Item) => (i.loose && i.id !== 'cushions' || i.id === 'fence' ? `object-fit:cover;height:${Math.min(26, artDef(itemArt(i, '')).h * 2)}px` : '');
  type Row = (typeof list)[number];
  const x = $derived(list.find((r) => r.i.id === chosen) ?? list[0]);
  const poor = (r: Row) => !r.owned && (r.locked || r.lack > 0);
  const standing = (r: Row) => (r.used ? TXT.inUse : r.owned ? TXT.shop.yours : r.locked ? TXT.shop.locked : r.lack > 0 ? `${r.i.price} ${TXT.coins.toLowerCase()}, ${TXT.short(r.lack).toLowerCase()}` : `${r.i.price} ${TXT.coins.toLowerCase()}`);
  /** Onde fica, ou de que época é; e o que faz, se fizer algo. */
  const where = (i: Item) => (i.season ? TXT.season[i.season] : i.spot ? TXT.shop.spots[i.spot] + (i.level ? ` ${i.level}` : '') : i.slot ? TXT.shop.slots[i.slot] : TXT.shop.treatsNote);
  const about = (i: Item) => fit(TXT.shop.about[i.level ? 'den' : i.id] ?? '', act.pet.life.sex);

  const full = (i: Item) => (isRoom(i) ? TXT.shop.noRoomIn : TXT.shop.noRoom);
  function open(i: number) { at = i; chosen = ''; message = ''; }
  function choose(id: string) { chosen = id; message = ''; }
  /** As setas andam pela prateleira, para os lados e entre as fileiras. */
  function keys(e: KeyboardEvent) {
    const all = [...shelf!.querySelectorAll<HTMLElement>('[role=radio]')], from = list.indexOf(x), cols = all.filter((b) => b.offsetTop === all[0].offsetTop).length;
    const to = { ArrowRight: from + 1, ArrowLeft: from - 1, ArrowDown: from + cols, ArrowUp: from - cols, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (!all[to]) return;
    choose(list[to].i.id);
    all[to].focus();
  }
  /** Compra mais uma cópia, que já vai para o quintal. */
  function again(i: Item) {
    const all = () => act.pet.yard.length + act.pet.room.length, n = all();
    act.pet.buy(i.id);
    chosen = i.id;
    message = all() > n ? TXT.bought : full(i);
    act.changed();
  }
  function press({ i, owned, lack, locked }: Row) {
    message = '';
    if (owned) { if (!act.pet.use(i.id)) { message = full(i); return; } }
    else if (locked) { message = isRoom(i) ? TXT.shop.lockedRoom : TXT.shop.lockedNote; return; }
    else if (lack > 0) { message = fit(TXT.shop.earn, act.pet.life.sex); return; }
    else if (isTreat(i)) {
      const r = act.treat(i.id);
      if (r === 'ok') ui.screen = null; else message = fit(TXT.treated[r as 'busy' | 'wait'], act.pet.life.sex);
      return;
    } else { act.pet.buy(i.id); message = i.spot && !act.pet.inUse(i.id) ? full(i) : TXT.bought; }
    chosen = i.id;
    act.changed();
  }
</script>

<div class="shop">
  <div class="kinds" role="group" aria-label={TXT.shop.kinds}>
    {#each kinds as k, i (k.name)}
      <button type="button" class="btn quiet" class:on={at === i} aria-pressed={at === i} aria-label={k.name} title={k.name} onclick={() => open(i)}><img src={artUrl(k.icon)} alt="" /><span aria-hidden="true">{k.name}</span></button>
    {/each}
  </div>
  <div class="middle">
    <h2 id="shelf">{kinds[at].name}</h2>
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div class="shelf" role="radiogroup" aria-labelledby="shelf" bind:this={shelf} onkeydown={keys}>
      {#each list as r (r.i.id)}
        <button type="button" role="radio" class="tile" class:used={r.used} class:poor={poor(r)} aria-checked={r === x} aria-label={`${r.name}: ${standing(r)}`} title={r.name} tabindex={r === x ? 0 : -1} onclick={() => choose(r.i.id)}>
          <img src={r.art} alt="" style={crop(r.i)} />
          {#if r.owned}<i class="mark" aria-hidden="true"></i>{/if}
          <span class="price" aria-hidden="true">{r.owned ? '' : r.i.price}</span>
        </button>
      {/each}
    </div>
  </div>
  <section class="detail frame" aria-label={x.name}>
    <div class="about">
      <div class="head">
        <img src={x.art} alt="" style={crop(x.i)} />
        <span class="coins"><img src={artUrl('thing/coin')} alt={TXT.shop.purse} />{ui.coins}</span>
      </div>
      <b>{x.name}</b>
      <p role="status">{#if message}<span class="news">{message}</span>{:else}{where(x.i)}. {about(x.i)}{#if x.i.copies && x.owned} {TXT.shop.have(act.pet.owned(x.i.id), x.i.copies)}{/if}{/if}</p>
    </div>
    <div class="deals">
    {#if x.used && playOf(act.pet, x.i.id)}<button type="button" class="btn" onclick={() => act.play(x.i.id)}>{TXT.shop.play}<span class="sr"> {x.name}</span></button>{/if}
    {#if x.again}
      <button type="button" class="btn buy" onclick={() => again(x.i)}><span class="sr">{TXT.more} </span><span aria-hidden="true">+1</span> <img src={artUrl('thing/coin')} alt="" />{x.again}<span class="sr"> {TXT.coins} {x.name}</span></button>
    {:else}
    <button type="button" class="btn buy" class:quiet={x.owned} aria-disabled={poor(x)} onclick={() => press(x)}>
      {#if x.owned}{x.used ? TXT.takeOff : x.i.spot ? TXT.place : TXT.wear}
      {:else if x.locked}{TXT.shop.locked}
      {:else if x.lack > 0}{TXT.short(x.lack)}
      {:else}{isTreat(x.i) ? TXT.give : TXT.buy} <img src={artUrl('thing/coin')} alt="" />{x.i.price}{/if}
      <span class="sr"> {x.owned ? '' : x.locked || x.lack <= 0 ? '' : TXT.coins} {x.name}</span>
    </button>
    {/if}
    </div>
  </section>
</div>

<style>
  /* Tudo cabe na janelinha: categorias, prateleira e o item escolhido, lado a lado. Só a prateleira rola. */
  .shop { --tile: 36px; display: grid; grid-template-columns: auto minmax(0, 1fr) 144px; grid-template-rows: minmax(0, 1fr); gap: 8px; height: calc(100% + 12px); min-height: 0; margin: -5px -7px -7px; }
  img { image-rendering: pixelated; object-fit: contain; }
  .kinds { display: grid; grid-auto-rows: minmax(24px, 30px); align-content: space-between; min-height: 0; overflow: auto; scrollbar-width: none; padding: 1px; }
  .kinds .btn { display: grid; place-items: center; width: 34px; height: 100%; min-height: 0; padding: 0; }
  .kinds img { width: 22px; height: 20px; }
  .kinds span { display: none; }
  .kinds .on { --face: #3b5dc9; --lit: #41a6f6; --rim: #ffcd75; }
  .middle { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
  .middle h2 { margin: 0 0 2px; line-height: 18px; }
  .shelf { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(auto-fill, var(--tile)); grid-auto-rows: max-content; align-content: start; gap: 4px; overflow: auto; padding: 1px; scrollbar-width: thin; scrollbar-color: #566c86 #1a1c2c; }
  .tile { position: relative; display: grid; justify-items: center; align-content: center; width: var(--tile); min-height: var(--tile); padding: 0; color: #f4f4f4; background: #333c57; border: 2px solid #566c86; cursor: pointer; }
  .tile img { width: calc(var(--tile) - 8px); height: calc(var(--tile) - 10px); }
  .tile:hover { border-color: #f4f4f4; }
  .tile[aria-checked='true'] { background: #3b5dc9; border-color: #ffcd75; box-shadow: 0 0 0 1px #ffcd75; }
  .tile:focus-visible { outline: 2px solid #f4f4f4; outline-offset: -4px; }
  .poor img { filter: grayscale(0.8) brightness(0.8); }
  .price { display: none; }
  /* Um canto dobrado marca o que já é seu; cheio, o que está em uso. */
  .mark { position: absolute; right: 0; top: 0; width: 10px; height: 10px; background: #94b0c2; clip-path: polygon(0 0, 100% 0, 100% 100%); }
  .used .mark { width: 14px; height: 14px; background: #a7f070; }
  .detail { display: flex; flex-direction: column; gap: 2px; min-height: 0; margin: 2px; padding: 4px 6px; }
  .about { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; scrollbar-color: #566c86 #1a1c2c; line-height: 1.25; }
  .head { display: flex; align-items: flex-start; justify-content: space-between; }
  .head > img { width: 44px; height: 30px; object-position: left; }
  .coins { display: flex; align-items: center; gap: 4px; font: var(--px)/1.25 var(--pix); color: #ffcd75; }
  .coins img, .buy img { width: calc(var(--px) * 0.875); height: calc(var(--px) * 0.875); }
  .detail b { display: block; }
  .detail p { margin: 0; color: #94b0c2; }
  .news { color: #ffcd75; }
  .deals { display: flex; }
  .deals .btn:not(.buy) { padding-inline: 6px; }
  .buy { flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px; margin: 0 2px 2px; padding-inline: 4px; }
  @container (max-width: 359px) { .shop { grid-template-columns: auto minmax(0, 1fr) 112px; gap: 5px; } }
  :global(.stage.big) .shop { grid-template-columns: auto minmax(0, 1fr) 192px; }
  /* Letra grande em janela estreita: sai o desenho da moeda, fica o que se lê. */
  @container (max-width: 639px) { :global(.stage.big) .buy img { display: none; } }
  @container (max-width: 359px) { :global(.stage.big) .shop { --tile: 34px; grid-template-columns: auto minmax(0, 1fr) 152px; gap: 4px; } :global(.stage.big) .kinds .btn { width: 30px; } }
  /* Na página, com espaço: nomes nas categorias e o preço embaixo de cada item. */
  @container (min-width: 640px) {
    .shop, :global(.stage.big) .shop { height: 100%; margin: 0; --tile: 72px; grid-template-columns: auto minmax(0, 1fr) 250px; gap: 16px; }
    .kinds { grid-auto-rows: 44px; align-content: start; gap: 8px; }
    .kinds .btn, :global(.stage.big) .kinds .btn { display: flex; justify-content: flex-start; align-items: center; gap: 8px; width: auto; height: 44px; padding: 0 12px; }
    .kinds .btn span { display: inline; }
    .shelf { gap: 8px; }
    .tile img { width: 56px; height: 44px; }
    .price { display: block; min-height: 20px; font: 16px/20px var(--pix); color: #ffcd75; }
    .tile[aria-checked='true'] .price { color: #f4f4f4; }
    .detail { padding: 14px; gap: 10px; }
    .head > img { width: 110px; height: 90px; }
    .detail b { margin: 6px 0 2px; font-size: 1.1em; }
  }
  @media (forced-colors: active) { .kinds .on, .tile[aria-checked='true'] { outline: 3px solid Highlight; outline-offset: -3px; } .mark { forced-color-adjust: none; } }
</style>
