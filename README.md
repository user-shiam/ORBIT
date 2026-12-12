# ORBIT — A Living Universe

**[Play ORBIT in your browser](https://user-shiam.github.io/ORBIT/)**

A mobile-friendly browser game about learning gravity and creating a solar system.

## Play on your phone

Open **[Play ORBIT in your browser](https://user-shiam.github.io/ORBIT/)** directly on your touch phone. No installation, account, or computer is needed to play the published game. Portrait mode gives the clearest layout.

- Tap the buttons and the playfield to place gravity wells.
- Drag a well to move it; use the on-screen strength controls to tune it.
- Tap **Run**, then lift your finger. You do not need to hold the screen while an orbit settles.
- When creating your system, tap a world and choose **Inspect**. Pinch with two fingers or use **+ / −** to zoom.
- Your progress saves in that browser on that phone. Keep its site data to keep your systems.

## Play in VR or AR

On a headset or AR glasses whose browser supports WebXR (for example Meta Quest Browser, Android XR, Apple Vision Pro Safari, or Chrome on an AR-capable Android phone), the starting page shows **Play in VR** and, where offered, **Play in AR**. The whole journey runs inside one headset session as real 3D scenes, not a flat copy of the page:

- Lessons and flights take place on a sheet of space that bends into a funnel under every star and well. Stars, worlds and wells are solid balls that sit in their dips.
- Creation chapters build a solar system on a disc in front of you, with a glowing star, planets, rings, moons and comets.
- Life chapters show a small landscape of coast, uplands and shallows, with plants and creatures you can see from any angle.
- The chapter map is a sky of chapter stars joined by your journey path. Pinch an available star to play it.
- Controls are raised buttons on a console below the scene. The only text is a caption sign above it.
- Point with a controller or your hand, then pull the trigger or pinch to press. Grab a well or world to move it; pull a world back to set its launch, then let go.
- **More** shows extra controls, **Recenter** moves the scene in front of you, and **Exit VR** returns to the page with your progress kept.
- A journey bar shows chapters completed and stars earned, and finishing a chapter sets off fireworks with a controller buzz.
- iPhone Safari and Firefox do not offer WebXR, so those buttons stay hidden there. Glasses that only mirror a phone screen show the normal game.


Install Node.js 20 or newer, then run:

```sh
npm start
```

Open http://localhost:4173. No package installation or compilation is required. On Windows, you can also double-click **Start ORBIT.cmd**.

To play on a phone, run **Play on phone.cmd**, connect both devices to the same Wi-Fi, and open the printed local-network address. Keep the computer running while you play.

## Play

Choose **Play ORBIT**. Twenty-nine connected chapters take you from simple gravity puzzles to a living solar system:

- Learn attraction, strength, particle receivers, repulsion, and balanced fields.
- Launch an orbit, escape naturally, visit elliptical gates, compare orbital periods, and adapt to a stronger star.
- Fly a probe around a black hole and through an exit gate, avoiding capture.
- Gather dust into a red dwarf, yellow star, or blue giant.
- Grow planets and choose hot, temperate, or frozen orbits.
- Add moons, planetary rings, and an asteroid belt.
- Deliver comet ice to a temperate rocky world and nurture a biosphere.
- Find solar harmony and explore eleven optional discoveries.

The first three lessons are untimed. The main action button guides your next step. In the orbit lessons, a faint band shows the distance that counts, the trail turns green while the orbit is balanced, a ring fills as the hold timer runs, and after a few unsettled seconds a hint explains what to change. Chapters 1–11 offer three optional stars each: complete the chapter, solve it without a guide, and solve it on the first run. Stars never lock progress. On supported phones, short vibrations mark placing a well, reaching balance and finishing a chapter; turn them off in Settings. Inspect worlds to rename them, change their orbit, or choose where moons and rings grow. Use touch, mouse, pinch, or the zoom buttons to explore.

After a reset, lessons 1–5 show your previous path as a dashed line. **Your sky** on the chapter map lights a star for every finished chapter across all 29 and collects 20 optional discoveries from the gravity, creation and life chapters. The Playground offers one optional daily challenge, chosen from the date on your device, with a streak count. In the creation chapters, **Save a postcard** (in Discoveries or My systems) downloads a picture of your system; nothing is uploaded. Settings include larger text, high contrast and a left-handed layout for the lesson controls. Attract wells show a plus and Repel wells a minus, so they can be told apart without colour.

In the community chapters (Commons, Two Futures and Exodus), the simulation sometimes pauses for a decision. You read reports that may disagree, each marked as reliable, partly confirmed, unconfirmed or rumour, then choose. Some effects only show seasons later, and no option guarantees peace. You follow one family in each community. Community figures are shown as estimates that get sharper as shared institutions grow. Two Futures ends with an account of how the history may be remembered, weighing welfare, freedom, stability, justice, lasting peace and truth. Rewind to compare another history. Crises are shown only through food, trust, displacement and institutions; violence is never depicted. If automatic pauses are off, the councils decide on their own.

Progress and up to eight systems save locally in your browser. **Continue journey** resumes your current chapter. **Chapter map** lets you revisit earlier lessons; **Playground** offers freeform practice.

This is a simplified gravity game. No accounts, ads, purchases, or analytics are included. Browser storage must remain available to keep saves between sessions.

The public version is published from `main`. Ongoing development takes place on `develop`.

## New controls on develop

- **Pull / Push:** touch and drag space to shape gravity. Lift your finger and the field fades over three simulation seconds. Gravity paint lasts eight seconds.
- **Impulse:** drag a planet or ice comet. The dotted path previews its motion; release to apply the arrow's push.
- **Intervention:** fields and impulses use a limited supply. Natural gravity is free, and each new creation chapter replenishes the supply. Guided gathering and Stabilize remain available as assists.
- **Rewind:** return up to three simulation seconds and pause to try another approach. Rewind history lasts for the current play session.
- **Time:** cycle through 1×, 4×, 8× and 32×. An unstable orbit or close comet encounter returns the game to 1×.
- **Lab:** reveal material, time, star details, and velocity/gravity vectors when you want them.

The final release check requires five uninterrupted seconds of natural balance after artificial fields disappear. These development changes can be reviewed by running `develop` locally; the public play link continues to serve `main`.

The develop journey now has eleven gravity lessons, six creation chapters, and twelve life-to-civilisation chapters. Science is optional: hold the button or S to reveal estimates, or tap the button to pin them. New orbital challenges keep previous paths and provide more visual guidance after mistakes. Launch choices and attempt counts stay on your device. These features have not been evaluated in a human learning study.

Dark Passage uses softened Newtonian gravity with an enlarged capture boundary for play. The black-hole artwork is schematic; relativity, light bending and time dilation are not simulated.

## Living worlds on develop

After Solar Harmony, choose **Explore your living world** or continue from the home screen. Twelve connected challenges introduce habitats, heritable variation, drift, selection, isolation, three-level food webs, collapse, recovery, communities, shared resources, crises and relocation. Existing orbital lessons and created systems remain available.

Follow the large next-step button: plant life, add animals, then **Watch what happens**. The map highlights where an action will happen. Guided playback pauses when your next decision is needed, and the button changes to **Next chapter** only after you meet the objective. You do not need to hold it. On a portrait phone, this button stays at the bottom of the screen.

**More tools** opens manual seeding, climate controls, time controls, history, predictions and community tools. **Science** reveals trait distributions, resource limits and food-web relationships. History retains recent events, rewind checkpoints and alternative branches. Societies support trade, shared-water agreements, relief, mediation and changing leaders. Exodus transfers a limited number of settlers to a prepared refuge on another stable planet from your own system.

These are aggregate, hypothetical alien-life and social models. Social-learning capability in Minds and stellar warming in Exodus are authored scenarios. They are not inevitable evolutionary stages or scientific forecasts. Ecology advances in model seasons while orbital physics is paused. Return to orbits to change a world; those conditions are reflected when you revisit its ecology. Simulation uses bounded worker steps with a local fallback. No million-year orbital propagation is claimed.

Life experiments use separate local storage and do not rewrite older orbital or creation saves. Each challenge starts with 120 energy; seeding and climate powers are fictional assists. Up to eight living-world experiments retain 120 recent events, eight checkpoints and four alternative histories each. Storage availability and device limits still apply.

Opening a migration corridor allows populations to reach empty neighbouring habitats; migration transfers existing organisms. Food-web objectives require connected populations in one habitat. Protect applies to the selected habitat. A colony pauses if its destination becomes unsafe, allowing you to repair the orbit and resume. Existing life saves migrate to the corrected rules without discarding worlds. If a save is unreadable, newer, or changed by another tab, the game preserves the original and keeps recent changes in the current session instead of overwriting it.

## Event-driven time and forecasts

**Next event** previews the scheduled dry season, volcanic veil, wet cycle or model stellar brightening. Advance to it to test the world. Potentially damaging events pause before starting until you explicitly resume; event/crisis pauses can be toggled in that panel. Temporary environmental effects expire independently of your climate pulses. The neutral Drift control disables environmental events to keep fitness equal.

**Predict** records a direction and confidence from 1 to 5. After advancing, the game compares actual organism abundance at the stopping season; changes within 10 percent count as similar. Warnings and chapter completion can shorten the requested jump, and the result states the actual duration. Confidence and outcomes remain local, without scores or claims about learning efficacy.

The calendar and predictions survive reload and rewind. Older living-world saves migrate their calendar forward from saved time without retroactive disasters. Deep Time here means moving to a significant model-season event; orbital physics stays paused, and it does not represent million-year orbital propagation.

## Watch the ecosystem

Living worlds now have an animated habitat map. Vegetation, plant eaters and hunters reflect the model's populations; settlements, trade routes and colony journeys appear when those systems exist. Tap the map or the habitat buttons to select an area, and use **Closer view** to inspect it. Choose **Watch what happens** to watch motion and seasonal change, or use **Run** under **More tools** for manual exploration. Science remains optional. Visual marks represent groups, not individual simulated organisms. Pausing and reduced motion stop decorative creature movement; rendering does not change model state or randomness.

Continue also retains access to an earned biosphere when an orbital edit changes its current surface appearance.
