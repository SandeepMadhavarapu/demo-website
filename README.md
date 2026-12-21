# Meridian

<!-- atlas:overview -->
![Scrolling through the Meridian architectural canvas](docs/walkthrough.gif)

This recording follows the camera as you scroll through the house. [Inspect the canvas renderer](index.html).

[**Project guide ↗**](https://sandeepmadhavarapu.github.io/SandeepMadhavarapu/atlas/#0/12) · [Evidence](index.html) · [Other projects](https://sandeepmadhavarapu.github.io/SandeepMadhavarapu/atlas/)

<details>
<summary>Explore one house through scroll.</summary>

One canvas drives the architectural sequence without a 3D library.

**Evidence** — The project includes a scroll audit and smoke test.

**Limits** — Concept study. Rendering depends on the device.

**Try it** — Open index.html and run node tools/scroll-audit.js after setup.

</details>
<!-- /atlas:overview -->

An interactive architecture experience. One canvas, one house, no 3D library.

`index.html` is the whole site — open it in a browser, or drop it on any static host.

---

## What changed: the scroll architecture

The site was **2460vh** of scroll. It is now **1270vh**, and every chapter has
more happening in it than before.

| Chapter | Was | Now | What the scroll buys |
|---|---|---|---|
| `#journey` | 900vh | **400vh** | 9 construction stages, ~38vh each |
| `#arrival` | 100vh | **100vh** | the camera retreats from the threshold |
| `#explore` | 300vh | **200vh** | 4 prompts; the model is driven by hand |
| `#proof` | 640vh | **340vh** | 6 facts × ~57vh, each one moving the building |
| `#finale` | 520vh | **230vh** | 4 lines and one continuous dissolve |

### The three modes

1. **Cinematic** — `#journey`. Scroll is the timeline. The building changes continuously.
2. **Hands-on** — `#arrival` + `#explore`. Scroll stops driving the model. Drag, hover,
   switch mode, move the sun.
3. **Cinematic again** — `#proof` + `#finale`. Scroll resumes and every figure is
   demonstrated on the model.

### The four fixes that removed the dead zones

**1. Progress is measured over the live window, not the section box.**
The old code used `(-rect.top) / (rect.height - innerHeight)`. That reaches 100%
while the chapter still owns another ~45vh of viewport, and those 45vh render a
frozen picture. Every chapter now normalises over the exact span in which it is
live, so no chapter has a pinned tail. This alone was most of the problem —
roughly 200vh of the old site was tail.

**2. The journey is mapped to construction events, not to equal fractions.**
`JMAP` is a curve from journey scroll to model timeline `p`. Every one of its
nine band edges is a *birth* in the geometry — podium, core, steel, ground
volumes, roof, glass, planting — so "The frame" is on screen exactly while the
frame goes up. The journey also now stops at the threshold (`p = 0.62`) instead
of running the entire timeline; exploded, plan and night moved to the chapters
that are actually about them.

**3. The hands-on chapter fills its own silence.**
If a prompt is up and its control has not been touched, the building
demonstrates that control: it orbits itself, points at its own parts, cycles the
five modes, runs the sun. The moment the visitor uses that control the
demonstration stops for good. There is also a three-degree ambient breath, so
the chapter is never frozen even for someone who touches nothing.

**4. Every property fact moves the building for its whole length.**
Not a step change at the card boundary — a continuous response. The four
bedrooms light one at a time, the areas accumulate over all eight rooms, the
x-ray ramps through the envelope, the explode separates as you read, the
reception pushes in, the sun runs to dusk. The model also *leads* the type by a
third of a band, so the change has begun before the next line finishes arriving.

---

## Scroll debug mode

Development only. Nothing is created or measured unless it is switched on.

- **Enable:** add `?debug` to the URL, or press **D** at any time.
- **Disable:** press **D** again.

It shows the current chapter, card, section progress, page progress, scroll
velocity, the timeline position, the model state and the full story state.

The line that matters is **Change /100px** and the verdict under it. It builds a
vector out of everything the visitor can see change — timeline position, camera
XYZ, assembly, explode, plan, night, x-ray, dissolve, sun, zoom — and divides
the distance that vector travels by the distance the page scrolled. Below
`DEAD_MIN` (1.1) while scrolling, the verdict turns red and counts the seconds.
If it ever goes red, that section is too long for what it contains.

**To ship without it:** delete the `08 · SCROLL DEBUG OVERLAY` block in the
stylesheet and the `08d · SCROLL DEBUG` block in the script. Nothing else
references them.

---

## Tools

Both need only Node (the smoke test also needs `npm i jsdom`).

```
node tools/scroll-audit.js    # walks the page offline, reports dead runs
node tools/smoke-test.js      # boots the page in jsdom and scrolls it end to end
```

`scroll-audit.js` reads the engine maths straight out of `index.html`, so it can
never drift from the page. It prints visual change per 100px for every card and
lists any run of scroll that falls below the threshold. Current output: **no dead
runs.** The hands-on chapter and the contact page are exempt, since their motion
comes from the visitor rather than from scroll.

`smoke-test.js` checks that all 25 cards are reachable, that two headlines are
never on screen at once, that the handover gaps stay short, and that nothing
throws. It passes at both desktop and phone viewports.

---

## Tuning

Almost everything worth changing is in two places.

- **Chapter lengths** — section `07 · SCROLL BUDGET` in the stylesheet. These are
  the only place scroll length is defined. Change one and re-run the audit.
- **Story and choreography** — section `08 · STORY` in the script. `JBAND` and
  `JMAP` set where each construction stage falls; the `PROOF` entries carry the
  per-fact response (`seq` sequential room highlight, `xr` x-ray ramp, `ex`
  explode ramp, `zm` camera push, `sun` sun sweep).

If you lengthen a chapter, run `tools/scroll-audit.js`. If it reports a dead run,
the chapter is longer than its content.

---

Sandeep Madhavarapu · interactive experiences for architecture & property
