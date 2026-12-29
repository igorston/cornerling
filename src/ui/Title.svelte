<script lang="ts">
  import { tick } from 'svelte';
  import { artUrl } from '../art/textures';
  import { fit, TXT } from '../data/strings';
  import { NEWS } from '../data/news';
  import { SPECIES } from '../species';
  import { copiedLine, prefs, ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const T = TXT.title;
  let box = $state<HTMLElement>();
  let name = $state('');
  /** O cartão sob o foco ou o mouse, na escolha do animal. */
  let near = $state(0);
  const life = $derived((ui.rev, act.pet.life));
  const born = $derived((ui.rev, ui.title, [
    ...(Object.keys(act.pet.sp.variants).length > 1 ? [act.pet.variant.name] : []), ...(life.rare ? [TXT.rares[life.rare]] : []), ...(life.sex ? [TXT.sexes[life.sex]] : []), act.pet.temper.name,
  ].map((s) => fit(s, life.sex))));
  const face = (sp: { id: string; first: { element: string } }) => artUrl(`${sp.id}/baby/head-happy`, `${sp.id}:${sp.first.element}`);

  // Cada passo começa com o foco no que se espera que a pessoa faça.
  $effect(() => { if (ui.title && !ui.screen) void tick().then(() => box?.querySelector<HTMLElement>('[data-first]')?.focus()); });

  /** Setas andam entre as opções, como em menu de jogo; Esc volta. */
  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && ui.title === 'news') { e.stopPropagation(); seen(); return; }
    if (e.key === 'Escape' && (ui.title === 'pick' || ui.title === 'wipe')) { e.stopPropagation(); ui.title = 'menu'; return; }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step || (e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'UL') return;
    const all = [...box!.querySelectorAll<HTMLElement>('button')], at = all.indexOf(box!.ownerDocument.activeElement as HTMLElement);
    e.preventDefault();
    all[(at + step + all.length) % all.length]?.focus();
  }
  // Quem trocou de computador começa pela cópia.
  let file = $state<HTMLInputElement>();
  let bad = $state('');
  async function open() {
    const f = file?.files?.[0], got = f && act.restore(await f.text());
    bad = f && !got ? TXT.loadBad : '';
    if (file) file.value = '';
    got?.apply();
  }
  async function again() { bad = (await act.autoCopy('resume')) ? '' : TXT.copy.fail; }
  // As que saíram desde a última vez, das mais novas às mais antigas. Lidas, somem do menu.
  const news = $derived(NEWS.filter((v) => v.n > prefs.news));
  function seen() { prefs.news = NEWS[0].n; act.changed(); ui.title = 'menu'; }
  function finish() { act.nameIt(name); act.enter(true); }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="title" class:stagey={ui.title === 'egg' || ui.title === 'born'} aria-label={T.label} bind:this={box} onkeydown={keys} inert={!!ui.screen}>
  {#if ui.title === 'menu'}
    <p class="logo" aria-hidden="true">Cornerling</p>
    <!-- O mouse e o teclado marcam a mesma opção: só uma fica acesa. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="list" onpointerover={(e) => (e.target as HTMLElement).closest<HTMLElement>('.opt')?.focus()}>
      {#if ui.hasSave}
        <button type="button" class="opt" data-first onclick={() => act.resume()}>{T.resume}<small>{ui.saveLine}</small></button>
        <button type="button" class="opt" onclick={() => (ui.title = 'wipe')}>{T.again}</button>
      {:else}
        <button type="button" class="opt" data-first onclick={() => (ui.title = 'pick')}>{T.begin}</button>
        <button type="button" class="opt" onclick={() => file?.click()}>{TXT.copy.open}</button>
        <input type="file" accept=".txt,text/plain" hidden bind:this={file} onchange={open} />
      {/if}
      <button type="button" class="opt" onclick={() => (ui.screen = 'settings')}>{T.options}</button>
    </div>
    {#if ui.hasSave && news.length}<button type="button" class="here new" onclick={() => (ui.title = 'news')}>{T.news}</button>{/if}
    {#if ui.hasSave && ui.canFloat}<button type="button" class="here" onclick={() => act.enter(false)}>{T.here}</button>{/if}
    {#if ui.hasSave}<p class="copy">{TXT.copy.last}: {(prefs.copied, copiedLine())}{#if ui.copy === 'paused'} <button type="button" class="here" onclick={again}>{TXT.copy.resume}</button>{/if}</p>{/if}
    {#if bad}<p class="copy" role="alert">{bad}</p>{/if}
  {:else if ui.title === 'news'}
    <div class="panel frame news" role="dialog" aria-labelledby="news-title">
      <h2 id="news-title">{T.news}</h2>
      <!-- A lista rola quando é comprida: precisa receber o foco, para rolar pelo teclado. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <ul tabindex="0" aria-labelledby="news-title">{#each news.flatMap((v) => v.list) as [what, how] (what)}<li><b>{what}:</b> {how}</li>{/each}</ul>
      <button type="button" class="btn" data-first onclick={seen}>{TXT.gotIt}</button>
    </div>
  {:else if ui.title === 'wipe'}
    <div class="panel frame" role="alertdialog" aria-labelledby="wipe-title" aria-describedby="wipe-ask">
      <h2 id="wipe-title">{T.again}</h2>
      <p id="wipe-ask">{T.wipe}</p>
      <div class="row">
        <button type="button" class="btn quiet" data-first onclick={() => (ui.title = 'menu')}>{T.back}</button>
        <button type="button" class="btn quiet" onclick={() => act.backup()}>{TXT.save}</button>
        <button type="button" class="btn danger" onclick={() => (ui.title = 'pick')}>{T.wipeYes}</button>
      </div>
    </div>
  {:else if ui.title === 'pick'}
    <h2>{T.pick}</h2>
    <div class="cards">
      {#each SPECIES as s, i (s.id)}
        <button type="button" class="btn card" data-first={i === 0 ? '' : undefined} onclick={() => act.choose(s.id)} onfocus={() => queueMicrotask(() => (near = i))} onmouseenter={() => (near = i)}><img src={face(s)} alt="" /><b>{s.name}</b><span>{s.about}</span></button>
      {/each}
    </div>
    <p class="about" aria-hidden="true">{SPECIES[near].about}</p>
    <button type="button" class="here" onclick={() => (ui.title = 'menu')}>{T.back}</button>
  {:else if ui.title === 'egg' && ui.egg === 'ready'}
    <div class="panel frame egg"><p>{act.pet.sp.family === 'pair' ? T.nest : T.egg}</p><button type="button" class="btn" data-first onclick={() => act.egg()}>{act.pet.sp.say.openEgg ?? TXT.openEgg}</button></div>
  {:else if ui.title === 'born'}
    <form class="panel frame born" onsubmit={(e) => { e.preventDefault(); finish(); }}>
      <h2>{T.born}</h2>
      <ul>{#each born as b (b)}<li>{b}</li>{/each}</ul>
      <label>{fit(T.name, life.sex)} <input type="text" data-first maxlength="16" bind:value={name} placeholder={TXT.noName} autocomplete="off" spellcheck="false" /></label>
      <button type="submit" class="btn">{ui.canFloat ? TXT.float : T.play}</button>
    </form>
  {/if}
</section>

<style>
  .title { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 10px; padding: 10px; overflow: auto; background: #1a1c2c80; }
  /* No ovo e no nascimento, a cena é a estrela: o painel fica no alto, sem escurecer nada. */
  .title.stagey { justify-content: flex-start; background: none; pointer-events: none; }
  .stagey .panel { pointer-events: auto; }
  .logo { margin: 0; font: 32px/40px var(--pix); color: #ffcd75; text-shadow: 0 3px #b13e53, 0 6px #1a1c2c; animation: drop 0.5s steps(6) both; }
  @keyframes drop { from { transform: translateY(-60px); opacity: 0; } }
  .list { display: grid; gap: 4px; min-width: 12em; }
  .opt { position: relative; display: grid; justify-items: center; min-height: 30px; padding: 3px 26px; font: var(--px)/1.25 var(--pix); color: #f4f4f4; background: #1a1c2ccc; border: 2px solid transparent; cursor: pointer; }
  .opt small { font: var(--fs)/1.3 system-ui, sans-serif; color: #c0d0dc; }
  .opt:focus { background: #3b5dc9; }
  .opt:focus small { color: #f4f4f4; }
  /* O cursor de jogo marca a opção, sem depender só da cor. */
  .opt::before { content: ''; position: absolute; left: 8px; top: 9px; width: 6px; height: 12px; background: #ffcd75; clip-path: polygon(0 0, 34% 0, 34% 17%, 67% 17%, 67% 33%, 100% 33%, 100% 67%, 67% 67%, 67% 83%, 34% 83%, 34% 100%, 0 100%); opacity: 0; }
  .opt:focus::before { opacity: 1; }
  .opt:focus-visible, .here:focus-visible { outline: 2px solid #ffcd75; }
  .here { min-height: 24px; padding: 2px 10px; font: inherit; color: #f4f4f4; background: #1a1c2ccc; border: 0; text-decoration: underline; cursor: pointer; }
  .copy { margin: 0; padding: 0 8px; color: #c0d0dc; background: #1a1c2ccc; }
  h2 { margin: 0; font: var(--px)/1.25 var(--pix); color: #ffcd75; text-align: center; }
  .cards { max-width: 100%; display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
  .card { display: grid; justify-items: center; align-content: start; gap: 4px; width: calc(var(--fs) * 14); max-width: calc(100% - 4px); padding: 8px 10px; }
  .card img { height: 52px; image-rendering: pixelated; }
  .card b { font-weight: 400; }
  .about { display: none; }
  /* Na janelinha, os cartões ficam lado a lado, só com o rosto e o nome; a frase do escolhido vem embaixo. */
  @container (max-width: 639px) {
    .title:has(.cards) { gap: 5px; padding: 4px; }
    .cards { gap: 4px; }
    .card { width: auto; flex: 0 1 auto; min-width: 76px; padding: 5px 2px; }
    .card img { height: 36px; }
    .card span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .about { display: block; margin: 0; padding: 0 8px; min-height: 1.3em; text-align: center; line-height: 1.3; color: #f4f4f4; background: #1a1c2ccc; }
  }
  .card span { font: var(--fs)/1.3 system-ui, sans-serif; }
  .panel { display: grid; justify-items: center; gap: 8px; max-width: 34em; margin: 2px; padding: 10px 16px; line-height: 1.4; }
  .panel p { margin: 0; text-align: center; }
  .new { color: #ffcd75; }
  .news ul { display: grid; gap: 5px; max-height: min(46vh, 260px); margin: 0; padding: 0 4px 0 18px; overflow: auto; }
  .row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
  .egg { grid-auto-flow: column; align-items: center; }
  .born { animation: drop 0.4s steps(5) both; }
  .born ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .born li { padding: 1px 8px; background: #29366f; }
  label { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 8px; }
  input { width: 12em; min-height: 28px; padding: 3px 8px; font: inherit; font-weight: 600; color: #f4f4f4; background: #333c57; border: 2px solid #566c86; }
  input:focus-visible { outline: 2px solid #ffcd75; outline-offset: 1px; }
  @container (min-width: 640px) { .logo { font-size: 64px; line-height: 72px; text-shadow: 0 5px #b13e53, 0 10px #1a1c2c; } .opt::before { top: 14px; width: 8px; height: 16px; } }
  :global(.stage.calm) .logo, :global(.stage.calm) .born { animation: none; }
  @media (prefers-reduced-motion: reduce) { .logo, .born { animation: none; } }
  @media (forced-colors: active) { .opt { border-color: ButtonText; } .opt:focus { outline: 3px solid Highlight; } }
</style>
