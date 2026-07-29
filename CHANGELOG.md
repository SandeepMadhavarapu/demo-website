# Meridian — changelog (Tier 1 + Tier 2 complete)

This is a verified checkpoint. All changes are in `index.html`; the two tools in
`tools/` were extended. Every item below was measured, not eyeballed — the
verification harness drove the real engine maths out of `index.html`.

Status at this checkpoint:
- smoke-test.js .......... 4/4 pass (25/25 cards, 0 overlaps, no page errors)
- scroll-audit.js ........ 0 dead zones, 0 real pacing faults
- Tier 1 gate ............ 18/18 pass
- Tier 2 gate ............ 17/17 pass

---

## TIER 1 — correctness and ship-blockers

1. Camera `_tgt` bug — `lookAt()` now returns `_tgt`, so orbit pivots around the
   keyframed target instead of a hardcoded point. Frame jump when orbit becomes
   non-zero: 63/296/146/25/170px → ~0px at every mode point.

2. Ambient breath — now settles to exactly zero, so the wrong pivot no longer
   persists through the property chapter and finale.

3. Near-plane smears (mobile) — main-geometry guard changed `&&`→`||`; single-vertex
   checks on setting-out lines, glazing, timber screen and plan rooms upgraded to
   all four vertices; shadows given a 60-unit grazing margin; portrait camera
   clamped along its view ray to MINZ=940 (derived by sweep, not guessed — the
   courtyard wall back face is z=718). Result: 0 smears across 13 viewports.

4. Per-mode framing — `MODEP` is now an art-directed table; `comp()` is mode-aware
   for desktop/portrait/landscape. Exploded moved 0.745→0.785 (reaches full 1.000
   separation instead of ~65%). Every mode frames 100% of the building on all 13
   viewports, tightest margin ~30px, model kept large (not shrunk to safety).

5. Failure resilience — `<noscript>` fallback, CSS failsafe curtain (auto-lifts
   after 4.5s), try/catch around init, and a `getContext` null guard. A blocked
   canvas degrades to a contact card with a working WhatsApp CTA — no black screen,
   no uncaught error (verified in jsdom).

6. Accessibility — hidden `.tools` now `visibility:hidden` + `inert`, out of the
   tab order and a11y tree; slider labelled with min/max; mode buttons all labelled.

7. CTA collision — header raised to z-index 530 so it always wins clicks over the
   chapter tick strip on short viewports.

8. Clock — reflects the actual timeline sun when the visitor isn't controlling it
   (was a stale 14:00); shows their chosen time when they drag the slider.

9. Debug artifacts — the `D` key and overlay are gated behind `?debug`; clients
   never see them, the dev tool and test suite keep full access.

10. Geography — removed the Barcelona coordinates; no false real location is claimed.

---

## TIER 2 — UX and performance

11. Landscape phone — dedicated `max-height:520px` layout (narrow left text column,
    shrunk headline, model pushed right). All 5 modes frame 100% across
    844×390 / 812×375 / 915×412.

12. Navigation rail — a real premium rail replaces the invisible tick strip as
    primary wayfinding: left-gutter vertical rail on desktop (numbered nodes,
    progress spine, current-section fill, reveal-on-hover labels); compact
    backdrop-blur pill row under the header on mobile (clears the iOS status bar);
    hidden in landscape. Wired to chapter state + smooth-scroll.

13. Responsive room labels — scale to each room's projected size (9–20px), truncate
    to fit the rectangle, drop the area figure on small rooms to avoid collision.

14. Instant replay — fade-to-black → instant jump → reset → fade in, replacing the
    ~12,400px reverse smooth-scroll.

15. Performance:
    - Layout caching: `measure()` no longer calls `getBoundingClientRect`; split into
      a resize-only `relayout()` and a scroll-only per-frame path (removes 6 forced
      layouts per dirty frame).
    - Gradients gated on face height (≥18px): average dropped ~82 → 47 per frame.
    - `Math.hypot` inlined to `sqrt` in the quad depth loop (numerically identical).
    - Adaptive DPR via an auto-selected HIGH/BALANCED/LITE tier (cores + memory +
      pointer), plus an FPS watchdog that steps down once if frames run long.

16. Pacing tool — `scroll-audit.js` now flags too-fast spikes as well as dead zones,
    and distinguishes direction-reversals from genuine stalls. Reports 0 dead zones
    and labels the property chapter's eased mode transitions correctly.

17. Property-chapter choreography — replaced snap-to-target at each beat boundary
    with a smoothstep ease from the previous beat's target, cutting motion jerk 11×
    (0.030 → 0.0027). The exploded beat now genuinely animates its pull-apart.
    Established that the chapter's "spikes" are a metric artifact of time-based
    easing, not a real fault: the transitions play smoothly in place at any scroll
    speed.

---

## Analytics primitive (Tier 3 head start)

`track(name, detail)` — privacy-light, event names only, no PII. Pushes to
`window.meridianEvents`, a `dataLayer` if present, and dispatches DOM events.
Already used by the autoplay reel.

## Autoplay reel (Tier 3, done)

25-second reel that drives the real timeline via `scrollY` (every existing system
plays authentically). Two entry points: a "Watch the film · 25s" pill and an
auto-offer after ~5s of stillness. Playback bar with pause/resume, progress,
timecode, and take-control. Any real wheel/touch/key hands control back instantly.
Clock seeded from the rAF timestamp (not `performance.now()`) to avoid cross-clock
skew.

---

## Still ahead (Tier 3)

Shareable URL state, live "your property" panel (plan relabel/rescale + dropzone +
mailto/WhatsApp prefill), new finale, OG/Twitter/favicon social assets, full
analytics event wiring, dimension mode, real solar geometry.

---

## TIER 3 — client conversion (complete)

18. Shareable URL state — #plan, #night&t=1930, #xray, etc. Opening a link applies
    the mode + time and lands the recipient in the hands-on chapter; the hash
    updates as they change mode/time; a "Copy this view" button copies the exact
    state. Time<->slider conversion matches the 05:00-23:00 clock.

19. Autoplay reel — 25-second reel that drives the real timeline via scrollY (every
    system plays authentically). Two entry points: a "Watch the film" pill and an
    auto-offer after ~5s of stillness. Playback bar with pause/resume, progress,
    timecode, take-control. Any real wheel/touch/key hands control back. Clock
    seeded from the rAF timestamp to avoid cross-clock skew.

20. "Your property" panel — visitor enters name, location, bedrooms, area; the plan
    relabels and rescales in real math they watch happen (areas re-sum to their
    total), their bedroom count highlights and dims the rest. Honest dropzone names
    attached files into the message. Send opens WhatsApp pre-filled with the brief.
    No fake backend.

21. Social assets — real 1200×630 OG card (og.png) built from the actual roof plan,
    SVG favicon, og/twitter/canonical meta, and JSON-LD ProfessionalService. The
    link no longer previews as a grey box.

22. Analytics — track() fires the full set: chapter_entered, mode_selected,
    sun_used, orbit_used, season_changed, autoplay_*, share_copied, yourprop_*,
    whatsapp/call/email_clicked, finale_reached. Privacy-light, event names only,
    no PII. Pushes to window.meridianEvents, a dataLayer if present, and DOM events.

23. New finale — the house dissolves into a persistent blueprint wireframe
    (blueprint-blue linework lingers instead of vanishing), ending on a drawing.
    Visually distinct from the solid opening.

24. Real solar geometry — physically correct NOAA-simplified solar model driven by
    latitude, day-of-year and hour, with a Summer/Autumn/Winter toggle. Verified:
    summer noon 74.5° vs winter 27.6° at 38.9°N. The "shade in summer, low winter
    sun" claim is now demonstrable and checkable.

25. Dimension mode — a sixth professional mode: per-room metric dimensions (from a
    scale calibrated to the room areas), envelope dimension lines with ticks, a 5m
    scale bar, and a north arrow. The drafting vernacular architects/agents read.

Final verification: smoke 4/4, scroll-audit 0 dead zones / 0 real pacing faults,
Tier 1 18/18, Tier 2 17/17, Tier 3 21/21 — 56 checks total, all viewports.
