# AGENTS.md

## What this is
A single-page static site (`public/`) with no build step. Cloudflare Workers serves `public/` as static assets, redeploying on every push to `main` (see `wrangler.jsonc`), at https://bubco.de. Asset paths are root-absolute (`/styles.css`), which only works at a domain root. Don't add a bundler or framework unless the user asks for one.

## Files
- `public/index.html`: page markup and the whole SVG scene (wall, space doodles, Bubbles, laptop, nap shade, moon, particle and speech-bubble layers). SVG layer order sets the z-order: the laptop sits in front of Bubbles, and Bubbles' right arm is drawn over the head so the cookie reaches the mouth.
- `public/styles.css`: all styling. Palette tokens are in `:root`. SVG text and stroke classes (`.skin`, `.line`, `.spark`, ...) are defined here too.
- `public/bubbles.js`: the animation engine, wrapped in one IIFE.
- `public/favicon.svg`: the NASA cap.
- `public/og.png`: the 1200×630 link-preview image (Bubbles flying in the helmet), rendered from the scene in headless Chrome. Re-render it if the character's look changes; `index.html` references it by absolute URL in the `og:image` tag.

## How the animation works
- **State machine**: `bubbles.state` is one of `idle | skip | type | bop | jump | nap | snack | blow | fly | music | bike`. Change it with `setState(name, { dur, target, fast, after, intent })`. `after` runs when a skip reaches its target, and `goType()` uses it to walk to the laptop before typing.
- **Pose**: each frame, `update()` sets target values in `want` (bob, lean, squash, arm angles, leg lifts, head tilt, face offset). These are eased into `pose`, then `draw()` writes SVG `transform` attributes. Bubbles is drawn in local units and scaled by `SIZE`, so any scene-space offset from Bubbles (speech, crumbs, notes) must be multiplied by `SIZE`. The origin is between the feet. The neck pivot is at (0, -205), the shoulders at (±38, -192). `armRPoint()` maps a point on the right arm (e.g. the bubble wand) into scene coordinates.
- **Arm angles**: a positive angle rotates clockwise. For the left arm that means outward. For the right arm, outward is negative.
- **Flying**: `launch()` starts `fly`: take off, loop around the room on a sine, land. `airborne()` (jump or fly) blocks other actions. The helmet and boot flames are only shown while flying.
- **Editor**: a `rows` array plus a `cur` line, rendered with a tiny regex highlighter. `autoType()` types lines from `LINES`. Real key presses go through `userKey()` and pause auto-typing for 1.5 s.
- **Speech vs soap bubbles**: the speech balloon is `#speech` (`say()`, `drawSpeech()`). Soap bubbles are particles from `spawnSoap()` that call `popSoap()` when they expire, which bumps the "bubbles popped" stat.
- **Reduced motion**: `REDUCED` and `AMP` scale amplitudes, speeds and particle rates.

## Conventions
- Animate only through SVG `transform`/`opacity` attributes, never layout properties.
- Copy is playful and lowercase in the UI. Avoid emoji. Use SVG or text glyphs instead.
- Keep it dependency-free.
