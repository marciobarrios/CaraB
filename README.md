# Cara B

Joc musical per a tota la família en una sola tauleta (o mòbil): escolta un fragment, posa la cançó al seu lloc de la línia del temps i, si creus que l'altre s'equivoca, crida «Cara B!».

## Jugar

```sh
pnpm install
pnpm dev        # mostra també l'adreça de la xarxa local, per obrir-lo des de la tauleta
```

Cal connexió: els fragments de 30 segons venen directament d'iTunes. La partida es desa al dispositiu.

## Desplegament

És a https://carab-kappa.vercel.app, protegit amb Vercel Authentication: cal entrar amb un compte que tingui accés al projecte. No es desplega sol en fer push; per publicar canvis:

```sh
vercel deploy --prod
```

## Canviar cançons

La llista és a `data/songs.txt`, amb una cançó per línia:

```
tema|artista|títol|any|id d'iTunes
```

L'id és opcional i serveix per triar una gravació concreta (per exemple, si surt un remix).

Per corregir un any o treure una cançó, edita la línia i executa `pnpm songs`. Per afegir-ne, busca'n abans el fragment:

```sh
node scripts/research.mjs itunes   # només busca les que no té desades a data/cache
pnpm songs
```

`pnpm songs` necessita `data/cache/itunes.json`, que no es puja al repositori. Si no el tens, la primera ordre el torna a crear (uns 15 minuts, perquè iTunes limita el ritme).

L'any és el de la primera publicació de la versió que sona. `node scripts/check-years.mjs` compara els anys amb iTunes, MusicBrainz i Wikidata després d'executar `research.mjs mb` i `research.mjs wd`.

## Codi

- `src/game.ts`: les regles, sense interfície. Els tests són a `src/game.test.ts`.
- `src/Table.tsx`, `src/Setup.tsx`, `src/Over.tsx`: les tres pantalles.
- `src/art.tsx`: avatars (DiceBear, CC0) i portades generades.

## Ús privat

Les condicions d'Apple només permeten els fragments per promocionar la seva botiga. Aquest projecte és per jugar a casa: no el publiquis obertament.
