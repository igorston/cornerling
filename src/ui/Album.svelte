<script lang="ts">
  import { artUrl } from '../art/textures';
  import { fit, TXT } from '../data/strings';
  import type { Sex } from '../core/life';
  import { ui, type Actions } from './state.svelte';

  let { act }: { act: Actions } = $props();
  const pet = $derived((ui.rev, act.pet));
  const day = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');
  const who = (gen: number) => pet.album.find((r) => r.gen === gen)?.name || TXT.gen(gen);
  const sp = $derived(act.pet.sp);
  const face = (stage: string, head: string, element: string) => artUrl(`${sp.id}/${stage}/${head}`, `${sp.id}:${element}`);
  /** Variação (se houver mais de uma), sexo (se houver) e temperamento. */
  const about = (element: string, temper: string, sex: Sex) =>
    fit([...(Object.keys(sp.variants).length > 1 ? [sp.variants[element].name] : []), ...(sex ? [TXT.sexes[sex]] : []), sp.tempers[temper].name].join(', '), sex);
  const sexOf = (gen: number) => pet.album.find((r) => r.gen === gen)?.sex ?? null;
</script>

{#key ui.rev}
  {#if pet.cards.length}
    <h2>{TXT.cards}</h2>
    <ul>{#each pet.cards as c, i (i)}<li><time>{day(c.at)}</time> {fit(TXT.seen(who(c.gen), sp.places[c.place % sp.places.length]), sexOf(c.gen))}</li>{/each}</ul>
  {/if}
  <h2>{TXT.family}</h2>
  {#if pet.album.length}
    <ul class="shelf">
      {#each pet.album as r (r.gen)}
        <li class="frame"><img src={face('adult', 'head-happy', r.element)} alt="" />
          <span><b>{r.name || TXT.noName}</b>{TXT.gen(r.gen)}. {about(r.element, r.temper, r.sex)}. {day(r.bornAt)} a {day(r.leftAt)}</span></li>
      {/each}
    </ul>
  {:else}
    <p>{TXT.lone}</p>
  {/if}
{/key}

<style>
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 2px 0; }
  .shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22em), 1fr)); gap: 8px; }
  .shelf li { display: flex; align-items: center; gap: 10px; margin: 2px; padding: 4px 8px; background: #333c57; }
  .shelf img { flex: none; width: 46px; height: 42px; object-fit: contain; image-rendering: pixelated; }
  b { display: block; }
  time, p { color: #94b0c2; }
  p { margin: 0; }
</style>
