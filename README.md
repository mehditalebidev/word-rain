# Word Rain

A typing game where words fall like rain. Type each word before it reaches the ground. Every correct
key plays the next note of a tune, so your typing becomes the melody. The better you type, the
harder it rains: the storm grows from a drizzle to a downpour.

- Pick a tune (for example *Ode to Joy*) before you start.
- The score panel shows the score, words per minute, accuracy and the combo.
- At the end, you can play back the melody that your typing made.
- The sound is made in the browser with the Web Audio API. There are no audio files.

Keys: type a word to lock on, `Esc` to let go, `Space` to pause, `Enter` to start or play again,
`←` and `→` to change the tune.

## Files

| Path | Content |
|---|---|
| `public/` | the game (plain HTML, CSS and JavaScript) |
| `archive/rhythm-version/` | an earlier version of the game with rhythm-based play |

## Run locally

No build step and no runtime packages are necessary. Serve the `public/` folder with any static web server:

```bash
npx wrangler dev        # http://localhost:8787
# or
python3 -m http.server 8000 --directory public
```

## Deploy

The project is set up for [Cloudflare Workers](https://developers.cloudflare.com/workers/) static assets
(free plan). Log in once with `npx wrangler login`, then:

```bash
npx wrangler deploy
```

## License

MIT, see `LICENSE`.
