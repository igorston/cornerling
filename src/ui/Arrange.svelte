<script lang="ts">
  import { tick } from 'svelte';
  import { itemArt } from '../art/manifest';
  import { artUrl } from '../art/textures';
  import { roomW } from '../core/room';
  import { ITEMS, isRoom, isYard } from '../core/shop';
  import { keyOf, type Placed } from '../core/yard';
  import { BAL } from '../data/balance';
  import { TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const { grid, deep } = BAL.world, T = TXT.arrange;
  // Arruma o lugar que se está vendo: o quintal, ou o lado de dentro.
  const inside = ui.inside, all = () => (inside ? act.pet.room : act.pet.yard), most = inside ? BAL.room.most[Math.max(0, act.pet.den - 1)] : BAL.world.most, wide = inside ? roomW(act.pet.den) : act.pet.width, title = inside ? T.titleIn : T.title;
  // A ordem do Tab, da esquerda para a direita, vale desde a abertura: mudar a ordem enquanto se move tiraria o foco do objeto.
  const order = [...all()].sort((a, b) => a.x - b.x || a.z - b.z).map(keyOf);
  const rank = (o: Placed) => { const i = order.indexOf(keyOf(o)); return i < 0 ? 99 : i; };
  const placed = $derived((ui.rev, [...all()].sort((a, b) => rank(a) - rank(b))));
  const stored = $derived((ui.rev, ITEMS.filter((i) => (inside ? isRoom(i) : isYard(i)) && act.pet.spare(i.id) >= 0)));
  let chosen = $state('');
  let message = $state('');
  let box = $state<HTMLElement>();
  /** Objeto na mão: onde o ponteiro desceu, e de onde o objeto saiu. */
  let hold: { o: Placed; px: number; py: number; x: number; z: number } | null = null;

  const current = $derived(placed.find((o) => keyOf(o) === chosen) ?? null);
  const where = (o: { x: number; z: number }) => T.at(Math.round(o.x / grid.x) + 1, Math.round(wide / grid.x) + 1, Math.round(o.z / grid.z) + 1, deep / grid.z + 1);
  const now = (o: { x: number; z: number }) => T.now(Math.round(o.x / grid.x) + 1, Math.round(o.z / grid.z) + 1);
  const at = (o: Placed) => { void ui.rev; void ui.frame; const b = act.boxOf(o); const w = Math.max(24, b.w), h = Math.max(24, b.h); return `left:${b.x - (w - b.w) / 2}px;top:${b.y - (h - b.h)}px;width:${w}px;height:${h}px;z-index:${100 - o.z}`; };

  /** O primeiro objeto; sem nenhum, o primeiro guardado; e sem nada, Pronto. */
  const first = () => (['.thing', '.put', '.done'].map((q) => box?.querySelector<HTMLElement>(q)).find(Boolean))?.focus();
  $effect(() => { void tick().then(() => first()); });
  function choose(o: Placed) { chosen = keyOf(o); message = ''; act.hold(o, o.x, o.z); }
  function down(e: PointerEvent, o: Placed) {
    if (e.button !== 0) return;
    choose(o);
    hold = { o, px: e.clientX, py: e.clientY, x: o.x, z: o.z };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) { if (hold) act.dragTo(hold.o, hold.x, hold.z, e.clientX - hold.px, e.clientY - hold.py); }
  function up() {
    if (!hold) return;
    const { o } = hold;
    hold = null;
    // Onde não cabe, volta para o lugar de antes.
    message = act.letGo(o) ? now(o) : T.no;
  }
  async function keys(e: KeyboardEvent, o: Placed) {
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
    if (way) { e.preventDefault(); e.stopPropagation(); chosen = keyOf(o); message = act.nudge(o, ...way) ? now(o) : T.edge; }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); store(o); }
  }
  async function store(o: Placed) {
    act.pet.store(o);
    act.hold(null);
    chosen = '';
    message = T.stored(TXT.items[o.id]);
    act.changed();
    await tick();
    first();
  }
  async function put(id: string) {
    const o = act.pet.place(id);
    if (!o) { message = T.full; return; }
    act.changed();
    choose(o);
    message = now(o);
    await tick();
    box?.querySelector<HTMLElement>(`[data-key="${keyOf(o)}"]`)?.focus();
  }
</script>

<section class="arrange" aria-label={title} bind:this={box}>
  <div class="tools">
  <div class="top frame" class:busy={!!current || !!message}>
    <h2>{title}</h2>
    <p role="status">{(ui.bad ? T.no : message) || (current ? TXT.items[current.id] : placed.length ? T.how(placed.length, most) : stored.length ? T.pick : inside ? T.noneIn : T.none)}</p>
    {#if current}<button type="button" class="btn quiet" onclick={() => store(current)}>{T.store}</button>{/if}
    <button type="button" class="btn done" onclick={() => act.arrange(false)}>{T.done}</button>
  </div>
  {#if stored.length}
    <div class="shelf frame" role="group" aria-label={T.shelf}>
      {#each stored as i (i.id)}{@const n = (ui.rev, act.pet.owned(i.id) - placed.filter((o) => o.id === i.id).length)}<button type="button" class="put" aria-label={`${T.put} ${TXT.items[i.id]}${n > 1 ? `, ${n}` : ''}`} title={`${T.put}: ${TXT.items[i.id]}`} onclick={() => put(i.id)}><img src={artUrl(itemArt(i, act.pet.sp.id))} alt="" class:long={i.loose || i.id === 'fence'} />{#if n > 1}<i aria-hidden="true">{n}</i>{/if}</button>{/each}
    </div>
  {/if}
  </div>
  {#each placed as o (keyOf(o))}
    <button
      type="button" class="thing" class:on={keyOf(o) === chosen} class:bad={ui.bad && keyOf(o) === chosen} data-key={keyOf(o)} style={at(o)} aria-label={`${TXT.items[o.id]}: ${(ui.rev, where(o))}`}
      onpointerdown={(e) => down(e, o)} onpointermove={move} onpointerup={up} onpointercancel={up} onfocus={() => { if (!hold && keyOf(o) !== chosen) queueMicrotask(() => choose(o)); }} onkeydown={(e) => keys(e, o)}
    ></button>
  {/each}
</section>

<style>
  .arrange { position: absolute; inset: 0; overflow: hidden; }
  /* O céu do zoom afastado é o lugar da barra: o quintal fica livre. */
  .tools { position: absolute; left: 6px; right: 6px; top: 6px; z-index: 300; display: grid; justify-items: start; gap: 6px; pointer-events: none; }
  .tools > * { pointer-events: auto; }
  .top { width: 100%; display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; padding: 1px 2px 1px 8px; }
  h2 { margin: 0; font: var(--px)/1.25 var(--pix); color: #ffcd75; white-space: nowrap; }
  p { flex: 1 1 7em; min-width: 0; margin: 0; line-height: 1.2; }
  .shelf { display: flex; gap: 3px; padding: 2px; overflow: auto; max-width: 100%; scrollbar-width: thin; scrollbar-color: #566c86 #1a1c2c; }
  .put { position: relative; flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; background: #333c57; border: 2px solid #566c86; cursor: pointer; }
  .put i { position: absolute; right: 0; bottom: -1px; padding: 0 1px 0 3px; font: 16px/13px var(--pix); font-style: normal; color: #1a1c2c; background: #ffcd75; }
  .put:hover { border-color: #f4f4f4; }
  .put img { width: 24px; height: 24px; object-fit: contain; image-rendering: pixelated; }
  /* Peças compridas mostram um pedaço, em vez de um fiapo. */
  .put .long { height: 18px; object-fit: cover; }
  .thing { position: absolute; padding: 0; background: none; border: 0; cursor: grab; touch-action: none; }
  .thing:hover { outline: 1px dashed #f4f4f4; }
  .thing.on { outline: 2px dashed #ffcd75; }
  .thing:active { cursor: grabbing; }
  /* Não cabe: vermelho, listrado e com contorno cheio, para não depender só da cor. */
  .thing.bad { outline: 3px solid #ef7d57; background: repeating-linear-gradient(45deg, #b13e5399 0 5px, #ffcd7566 5px 8px); cursor: no-drop; }
  .thing:focus-visible, .put:focus-visible { outline: 2px solid #ffcd75; outline-offset: 1px; }
  /* Com algo a dizer, o título cede o lugar na janelinha. */
  @container (max-width: 639px) { .busy h2, :global(.stage.big) h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
  @container (max-width: 400px) { h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
  @container (min-width: 640px) { .put { width: 44px; height: 44px; } .put img { width: 34px; height: 34px; } }
  @media (forced-colors: active) { .put { border-color: ButtonText; } .thing.on { outline-color: Highlight; } }
</style>
