# Goldberg's toy factory

Day 6 of [Advent of AI Slop](https://advent-of-slop.quesma.com), December 2026. Demos of one idea, a toy factory
built as a Rube Goldberg machine, to pick from:

- [`/a/`](a/): one long side-view machine with real physics, one ball through 15 stages (gravity, energy,
  electricity, spring, flight, pulley, buoyancy, light, lever, resonance, adiabatic fire piston, a hanukkiah,
  pressure, heat, gears with an RC delay), each with a small puzzle, ending in a boxed gift.
- [`/c/`](c/): a meme factory in December, one long line from raw concepts to wrapped meme toys, with things to
  find by clicking, and winter holidays of many traditions.
- [`/b/`](b/): a belt factory with boxes inside boxes and time portals. Halted, kept for its ideas.

## Sources

No external data, pictures or sounds. Everything is drawn in code on a canvas, sounds are made with WebAudio, and
emoji come from the system font. Meme stand-ins are original drawings of well-known compositions.

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code, one main session with one background builder per demo, each testing its own page in
  headless Chromium through Playwright.
- Tokens: at 2 h 36 min, 1.3M output, 18k input, 2.4M cache write and 144M cache read on Claude Fable 5.2
  (about $104), 95% of it in the builders; about $164 by the end of the session, some seven and a half hours in.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```
