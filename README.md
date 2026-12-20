# bubbles.js

A single static web page about Bubbles: an almost-six-year-old in a yellow puffer jacket who writes block code in the laptop.

Bubbles is a hand-drawn SVG character animated with plain JavaScript. Bubbles skips around the playroom, has freeze-dance parties, puts on a space helmet and flies around in rocket boots, blows soap bubbles that float up and pop, eats cookies (bite by bite) and goes to bed. A live editor beside the playroom fills up with "kindergarten code" as Bubbles types.

## Play with it

- **Any key**: Bubbles runs to the laptop and types what you press.
- **Click Bubbles**: Bubbles jumps.
- **Click the floor**: Bubbles skips there.
- **Buttons**: blast off, laptop time, music time, snack time, blow bubbles, dance party, bedtime.

Motion is reduced automatically for visitors with `prefers-reduced-motion` set.

## Tech

- Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.
- One inline SVG scene in `public/index.html`, animated by a single `requestAnimationFrame` loop in `public/bubbles.js`.
- Fonts come from Google Fonts (Grandstander, Bricolage Grotesque, DM Mono).
- Hosted on GitHub Pages at https://bubco.de. `.github/workflows/pages.yml` publishes the `public/` folder on every push to `main`.

## Run locally

Any static file server works, for example:

```sh
npx serve public
# or
python3 -m http.server --directory public 8080
```
