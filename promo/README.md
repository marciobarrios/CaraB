# Promo videos

The rendered videos (`promo/*.mp4`) are ignored by git; these files generate them.

The film shows the real game screens (`src/`) inside a drawn tablet. Text and scenes are in `film.tsx`, timings in `cues.json` (shared with the music), and the original soundtrack in `sound.py`.

```sh
pnpm exec vite --port 5199 --host 127.0.0.1                     # leave it running
node promo/render.mjs /tmp/frames                               # add --stills 1,2.5 for single frames
uv run --no-project --with numpy,scipy promo/sound.py /tmp/sound.wav
ffmpeg -framerate 30 -i /tmp/frames/%05d.jpg -i /tmp/sound.wav -af loudnorm=I=-14:TP=-1.5,aresample=48000 \
  -vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart promo/cara-b.mp4
```

## Interactions film (X)

`x.tsx` shows the interactions up close and plots a value read live from the game. Same steps, with these changes:

```sh
node promo/render.mjs /tmp/frames --film x --lang en            # or es
uv run --no-project --with numpy,scipy promo/sound_x.py /tmp/sound.wav
```

It runs at 60 fps, so ffmpeg needs `-framerate 60`. Shot times are in `x.tsx`; `sound_x.py` repeats them by hand.

## Share image

`share.tsx` draws the image that X and other networks show with the link. With Vite running as above, `node promo/share.mjs` writes it to `public/share.jpg`, which is committed.
