# Backlog

Ideas agreed as worth keeping but not scheduled. Each is a mockup first (`npm run mockups`), then a build.

## Ambient life on the desk (mockup section 5)

Parked on 2026-11-27. The candle and the moth were picked for mocking up now; these were not:

- **Desk clock or watch** whose hands move with the story's time. *Built 2026-11-29: `watch` / `pocket-watch` desk objects (src/book/watch.ts), `ambient.watch` (time, seconds; a step's `time` swings the hands forward), in the sandbox.*
- **Phone notification**: the screen lights up on a story beat, then dims. Needs the phone on the desk (`props`). *Built 2026-11-29: `ambient.phone` (marks/count/seed, message, buzz, glow, lit, clock with the story's time; a step's own beats), the phone's screen asleep by default with a sheen that follows the light (src/book/phone.ts), in the sandbox.*
- **Dust motes** drifting through the light pool in the lamp and dawn moods. *Built 2026-11-29 with a light beam as its own effect: `ambient.beam` (from, angle, width, strength, colour; a step turns it on/off) and `ambient.dust` (count, size, drift, near, seed, strength), src/book/dust.ts. The dust floats in the beam while it is on (priority), otherwise in the mood light's pool, moving with it; the specks wander on (no loop). Sandbox: settings, per-move changes, demos (also for the watch and the phone).*
- **Snow at the window** (mockup section 5, "Window light and snow"). *Built 2026-11-29: `ambient.window.weather: 'snow'` and `window.snow` (amount, wind, size, settle, seed; a step may change the amount, easing over `fade`), src/book/snow.ts. Far flakes tiny specks, nearer ones six-armed crystals (six patterns) turning as they fall, as soft shadows inside the panes; the window light cooler and a little brighter; a thin ridge on each pane's lower edge (worked out from the panes' outlines) that builds with the story's time and holds when the snow stops, flakes sinking into it. Rain films unchanged. Sandbox: weather and snow settings, per-move snow change, demo.*
- **Cloud shadow or lamp flicker**: a slow shadow crossing the desk, or the desk lamp dipping for a moment.
- **Draught**: a page corner or a loose sheet lifting slightly.
- **Coffee going down**: the level in the mug drops across the film and a new ring is left on the notes. Needs the mug on the desk.

Rules that apply to all of them (already decided):

- An effect is anchored to its object on that desk and left out when the object is not there (desks can be shuffled with `propSeed`).
- Every knob is a property with a sensible default; nothing changes in one frame; shadows follow the mood light.

## Desk objects (mockup sections 3b, 3c)

- **Christmas on the desk**: a candy cane, a wrapped present, a sprig of pine with its cone, a glass bauble and a string of fairy lights. *Built 2026-11-29: `candy-cane`, `present`, `pine-sprig`, `bauble` and `fairy-lights` desk objects (src/book/xmas.ts), never dealt by a shuffle, only by name; their looks are `propOptions` (stripes; paper and ribbon; cone; colour; bulbs, `on`, `twinkle`); the lights are lit over the mood light every frame by ambient.ts, each bulb on its own slow rhythm, and `ambient.lights` (`on`, `twinkle`) on a step eases them on or out, the pack's switch sliding; in the sandbox: desk settings, right-click links, per-move changes and the "Christmas on the desk" demo.*
