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

## Run

Install Node.js 20 or newer, then run:

```sh
npm start
```

Open http://localhost:4173. No package installation or compilation is required. On Windows, you can also double-click **Start ORBIT.cmd**.

To play on a phone, run **Play on phone.cmd**, connect both devices to the same Wi-Fi, and open the printed local-network address. Keep the computer running while you play.

## Play

Choose **Play ORBIT**. Ninety connected chapters take you from simple gravity puzzles to a living solar system:

- Learn attraction, strength, particle receivers, repulsion, and balanced fields.
- Launch an orbit, escape naturally, visit elliptical gates, bet on lap counts, and adapt to a stronger star.
- Fly a probe around a black hole and through an exit gate, avoiding capture.
- Solve 13 practice puzzles: hold fast and slow stars, lift and drop streams, slip past suns, and escape with a small push or even a pull.
- Take on 12 harder challenges: precise orbits, a time limit, coral push stars, narrow gates and a grand finale.
- Master 12 expert puzzles: Repel-only and weak-field streams, four systems at once, tiny budgets, long pulls and a final test.
- Finish with 12 master puzzles: boomerang streams, a 12-second sprint, five systems at once, a pinball path and a grand orbit.
- Become a legend with 12 more: Repel-only turns, a ring of suns, a crowded sky, six systems and an exact-strength orbit.
- Gather dust into a red dwarf, yellow star, or blue giant.
- Grow planets and choose hot, temperate, or frozen orbits.
- Add moons, planetary rings, and an asteroid belt.
- Deliver comet ice to a temperate rocky world and nurture a biosphere.
- Find solar harmony and explore eleven optional discoveries.

The first three lessons are untimed. The main action button guides your next step. In the orbit lessons, a faint band shows the distance that counts, the trail turns green while the orbit is balanced, a ring fills as the hold timer runs, and after a few unsettled seconds a hint explains what to change. Chapters 1–11 offer three optional stars each: complete the chapter, solve it without a guide, and solve it on the first run. Stars never lock progress. On supported phones, short vibrations mark placing a well, reaching balance and finishing a chapter; turn them off in Settings. Inspect worlds to rename them, change their orbit, or choose where moons and rings grow. Use touch, mouse, pinch, or the zoom buttons to explore.

Some chapters let you win with a simple number rule. Chapters 20, 25, 31, 60 and 72 show a speed tag on each star: multiply the speed by itself to find the pull (1.2 × 1.2 = 1.44, so about 145%). Chapter 7 keeps your lowest escape speed, and chapter 9 asks how many laps the inner world makes while the outer world makes one. ORBIT softens gravity near each centre, so its numbers are close to real orbits only when orbits are wide.

**Navigator** opens after chapter 11: 39 optional missions won with real spaceflight maths. Match the rhythm of Jupiter's moons, climb and drop between orbits with two pushes, time a meeting with a station, find the launch angle for Mars and for the trip home, weigh a star from its moon, park a satellite over one spot, and use a moving planet to speed up or slow down. Later missions predict a comet's top speed, time a lap with pi, aim a signal at a moving planet, balance two stars and catch a station by braking. Two voyages, one out and one home, each join three steps into one flight. The newest ones find a hidden rock by its echo, measure a planet with two sticks, judge a star’s distance and a planet’s size, find where two pulls cancel, spin a station to make gravity, and load a rocket with just enough fuel. The last eight cover an eclipse, how many worlds fit in a giant, a sideways push, the age of a rock, a ship heard by its stretched beeps, a comet’s lap time, a soft landing, and a trip where you turn round half way. A miss shows the rule. Missions have their own save and never hold back the 90 chapters.

After a reset, lessons 1–5 show your previous path as a dashed line. **Your sky** on the chapter map lights a star for every finished chapter across all 90 and collects 20 optional discoveries from the gravity, creation and life chapters. The Playground offers one optional daily challenge, chosen from the date on your device, with a streak count. In the creation chapters, **Save a postcard** (in Discoveries or My systems) downloads a picture of your system; nothing is uploaded. Settings include larger text, high contrast and a left-handed layout for the lesson controls. Attract wells show a plus and Repel wells a minus, so they can be told apart without colour.

In the community chapters (Commons, Two Futures and Exodus), the simulation sometimes pauses for a decision. You read reports that may disagree, each marked as reliable, partly confirmed, unconfirmed or rumour, then choose. Some effects only show seasons later, and no option guarantees peace. You follow one family in each community. Community figures are shown as estimates that get sharper as shared institutions grow. Two Futures ends with an account of how the history may be remembered, weighing welfare, freedom, stability, justice, lasting peace and truth. Rewind to compare another history. Crises are shown only through food, trust, displacement and institutions; violence is never depicted. If automatic pauses are off, the councils decide on their own.

Progress and up to eight systems save locally in your browser. **Continue journey** resumes your current chapter. **Star Birth** opens after chapter 11; the 61 puzzles in chapters 12–72 are optional. **Chapter map** lets you revisit earlier lessons; **Playground** offers freeform practice.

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

The develop journey now has eleven gravity lessons, thirteen practice puzzles, twelve challenges, twelve expert puzzles, twelve master puzzles, twelve legend puzzles, six creation chapters, and twelve life-to-civilisation chapters. Science is optional: hold the button or S to reveal estimates, or tap the button to pin them. New orbital challenges keep previous paths and provide more visual guidance after mistakes. Launch choices and attempt counts stay on your device. These features have not been evaluated in a human learning study.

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

## Licence

- The game's code is under the [MIT licence](LICENSE).
- The learning content (chapter and lesson text, level designs and artwork) is under [CC BY-NC-SA 4.0](LICENSE-CONTENT.md).
