# Cara B

A music game for the whole family on a single tablet (or phone): listen to a clip, put the song in its place on the timeline and, if you think someone else got it wrong, shout "Cara B!".

The game itself is in Spanish and Catalan.

## Play

```sh
pnpm install
pnpm dev        # also prints the local network address, to open it from the tablet
```

It needs an internet connection: the 30-second clips and the covers come straight from iTunes. The game in progress is saved on the device.

## Tests

```sh
pnpm test
```

The tests run on [Bun](https://bun.sh) 1.5 or later, which has to be installed separately. Playing and building the game don't need it.

## Deployment

It lives at https://carab.marciobarrios.com and is public. The GitHub repository is connected to Vercel, so merging a pull request into `main` deploys it to production. Each pull request also gets its own preview deployment, which needs a Vercel login to open.

## Changing songs

The list is in `data/songs.txt`, one song per line:

```
theme|artist|title|year|iTunes id
```

The id is optional and picks a specific recording (for example, if a remix comes up). Songs marked as explicit always need it, because the iTunes search leaves them out.

To correct a year or remove a song, edit the line and run `pnpm songs`. To add songs, look up their clips first:

```sh
node scripts/research.mjs itunes   # only looks up the ones not already saved in data/cache
pnpm songs
```

`pnpm songs` needs `data/cache/itunes.json`, which isn't committed to the repository. If you don't have it, the first command creates it again (about 15 minutes, because iTunes limits the request rate).

The year is when the version you hear was first released. `node scripts/check-years.mjs` compares the years with iTunes, MusicBrainz and Wikidata, after running `research.mjs mb` and `research.mjs wd`.

## Code

- `src/game.ts`: the rules, with no interface. The tests are in `src/game.test.ts`.
- `src/Table.tsx`, `src/Setup.tsx`, `src/Over.tsx`: the three screens.
- `src/art.tsx`: avatars (DiceBear, CC0), record covers and the generated ones that stand in when a cover doesn't load.

## Private use

Apple's terms only allow the clips and covers to be used to promote its store. This project is for playing at home: don't publish it openly.
