<script lang="ts">
  import { artUrl } from '../art/textures';
  import { TXT } from '../data/strings';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const pet = $derived((ui.rev, act.pet));
  const day = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');
  const who = (gen: number) => pet.album.find((r) => r.gen === gen)?.name || TXT.gen(gen);
  const sp = $derived(act.pet.sp);
  const face = (stage: string, head: string, element: string) => artUrl(`${sp.id}/${stage}/${head}`, `${sp.id}:${element}`);
</script>

{#key ui.rev}
  <h3>{TXT.now}</h3>
  <div class="one"><img src={face(pet.life.stage, 'head', pet.life.element)} alt="" />
    <span><b>{pet.life.name || TXT.noName}</b>{TXT.gen(pet.life.gen)}. {pet.variant.name}, {pet.temper.name}. {day(pet.life.bornAt)}</span></div>
  {#if pet.cards.length}
    <h3>{TXT.cards}</h3>
    <ul>{#each pet.cards as c, i (i)}<li><time>{day(c.at)}</time> {TXT.seen(who(c.gen), TXT.places[c.place % TXT.places.length])}</li>{/each}</ul>
  {/if}
  <h3>{TXT.family}</h3>
  {#each pet.album as r (r.gen)}
    <div class="one"><img src={face('adult', 'head-happy', r.element)} alt="" />
      <span><b>{r.name || TXT.noName}</b>{TXT.gen(r.gen)}. {sp.variants[r.element].name}, {sp.tempers[r.temper].name}. {day(r.bornAt)} a {day(r.leftAt)}</span></div>
  {:else}
    <p>{TXT.lone}</p>
  {/each}
{/key}

<style>
  h3 { margin: 8px 0 4px; font-size: 1em; color: #ffcd75; }
  h3:first-child { margin-top: 0; }
  .one { display: flex; align-items: center; gap: 10px; min-height: 46px; }
  .one img { width: 46px; height: 42px; object-fit: contain; image-rendering: pixelated; }
  b { display: block; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 2px 0; }
  time { color: #94b0c2; }
  p { margin: 0; color: #94b0c2; }
</style>
