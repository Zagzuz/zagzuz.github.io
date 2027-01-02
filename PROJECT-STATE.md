# Project state · 2027-01-02

Ruslan's tiny bilingual site is a pixel-art Osaka street for people he meets, often through a meishi QR code. The root opens in Japanese with an English toggle. The system color scheme selects dusk or night.

## Where things live

- `index.html` and `style.css` lay out the neon name, slim intro, railway and street. The cinema, butai teaser, GitHub terminal and X billboard sit above the bottom street.
- The red post box links to [email](mailto:heckfynook@gmail.com). Its pixel plate reads “メール” in JA and “email” in EN. The green sign shows only the LINE mark and opens [Ruslan’s LINE contact](https://line.me/ti/p/QEdnSrMvsf) in a new tab.
- Tap the railway strip or type `play` to start LOOPLINE. The loader fetches `game.js` and `route.json` together. The game still reads boke/tsukkomi lines from `lines.json`. The results button opens the pixel map in `route-map.js`.
- `widgets.js` reads `data.json`. The cinema uses three manually curated watches with local posters, localized titles and links. Letterboxd blocks watched-list automation. The older `latest.json` is outside this path.
- [refresh-widgets](.github/workflows/refresh-widgets.yml) runs daily at 18:17 UTC (03:17 JST the next day), on manual dispatch or when its workflow changes on `main`. It runs `scripts/refresh-data.py` on `dev`, refreshes GitHub and preserves the film override and X. Without an override it tries Letterboxd diary RSS and Filmarks matching. Changed data and assets go to `dev`. The job requests Impeccable, falls back to the same checks if no run appears, then fast-forwards `main` after success.

## Recent decisions on dev

- **Task 1** grew buildings and the X post to fit their plots. `scenery.js` fills remaining gaps with pixel art, including the queue and bicycle.
- **Task 2** replaced the single cinema caption with a title and year on each poster. Hover, keyboard focus or a 450 ms hold shows it. A normal tap follows the link.
- **Task 3** gave Momotaro and the oni a seamless seven-beat, 14-second fight in `vignette.js`. It pauses off-screen and in hidden tabs. Reduced motion shows the opening standoff.
- **Task 4** added the [rules and checks](RULES-AND-VALIDATION.md) and [milestone log](PROGRESS-LOG.md). Site files are unchanged.

Tasks 2–4 were published to `main` at `887bc13`.

- **Task 5** documented [Ruslan’s approved occupation and the weekly X routine](RULES-AND-VALIDATION.md#keep-the-site-personal). Keep the bilingual “Software engineer” intro. The supervising bot checks @zagzuz weekly and uses Codex for updates.
- **Task 6** sized the cinema and X billboard to their content. At 1920 px the current portrait measures 203 × 360 px. The contacts share the pavement with the fight. Below 680 px the fight sits under both contacts. Chromium checks covered 390, 768, 1280, 1440 and 1920 px in both languages and themes.
- **Task 6 follow-up** removed the minimum text width for side-by-side X posts. The gap and inner padding are each 12 px. With the ski post, the frame narrowed from 397.1 to 334.3 px at 1280 and from 468.4 to 380.5 px at 1920. The photo stayed the same size at both widths.
- **Task 7** made the [20 site versions](RULES-AND-VALIDATION.md#versions) a required check on every change. Keep each original X post with its translation. Short portrait captions wrap so the same scenery fits in JA and EN. Narrow layouts keep the cat and lamp in the lane and omit the duplicate pair beside LINE. LOOPLINE uses localized station names, scores and feedback. Releasing a mouse outside the railway now ends the hold, as on touch.
- **Task 8** removed the email form, letter animation and separate contact captions. Tab moves from the post box directly to LINE. Both links retain their glow and focus ring across all 20 site versions.
- **Task 9** halved the time to reach 95% of LOOPLINE’s speed increase from 144 to 72 seconds. The cap remains 1.8× starting speed. Held jumps clear wide gaps during quiz slowdowns. Localized button placement no longer changes the sequence of trains or gaps.
- **Task 9b** schedules the first boke after 9.25–10.75 seconds of active play. If dialogue loads late, the first boke stays due. Later bokes appear 15–25 seconds after an answer or timeout, regardless of train speed.
- **Task 10** merged both pacing changes into dev. LOOPLINE reshuffles all 12 lines after each deck and prevents an immediate repeat. Success and timeout signs clear the score at 390 px. All 20 Chromium versions passed. JA and EN runs reached 25 bokes each with emulated touch at 390 px and mouse at 1280 px.
- **Task 11** fixed moving LOOPLINE labels by rounding each plate’s horizontal drawing position to a whole canvas pixel during runs. Particles now draw behind the plates. All 19 station names stayed pixel-stable across 21 sampled speeds in all 20 Chromium versions. Early and top-speed captures also passed with reduced motion.
- **Task 12** removed LOOPLINE’s speed cap. The first 72 seconds keep the old curve. After that, speed continues at the same slope, adding about 0.10× starting speed per minute. Train artwork keeps its size limit. Roof lengths and gaps follow the uncapped speed, and resizing preserves jump timing. The game checks the path across each physics step for landings and plate pickups. All 20 Chromium versions passed above 2.5× with normal and reduced motion. Five 20-minute simulations reached a target of 3.63× without a fall.

- **Task 13** added winter art from December 1 through the last day of February. `motion.js` checks the visitor’s local date on page load. Use `?season=winter` or `?season=off` to test both scenes across language changes. Only LOOPLINE characters wear hats, including the loading tanuki and both passenger drawings. Snow stays still with reduced motion and pauses in hidden tabs. All 20 versions passed in Chromium. Off-season screenshots matched the original with fixed randomness and reduced motion.

- **Task 13 fix 1** placed Momotarō’s brim on his headband and fitted both passenger hats inside their frames. The winter passenger train draws in front of the wires and the answer button avoids its window. All 20 off-season captures matched the previous revision pixel for pixel with fixed randomness and reduced motion.

- **Task 13 fix 2** keeps the single street snow layer above the pavement and road and below the shops. Its existing CSS inset follows the street as content changes. All 20 Chromium versions showed flakes across Momotarō and the footer. Off-season captures matched 2892a29 pixel for pixel.

## Task 14 · Kansai route

- The [offline generator](scripts/route/README.md) uses MLIT National Land Numerical Information Railway N02-24 (2024-12-31). Keep the raw archive outside Git. The map links the localized adaptation credit and CC BY 4.0 licence from `route.json`.
- The walk goes from 西明石 / Nishi-Akashi through Kobe, Osaka and Kyoto to 平城山 / Narayama. It covers 149 of 149 configured stations on ten services in 168 steps, with 19 revisits and 320.1 km of track. Ten revisits come from the Kameoka branch. The generator uses shortest paths, 16 seeded nearest-neighbor starts and 2-opt to favor coverage, then fewer revisits, then distance. Global optimality is unproven.
- The route stays open. At either end play reverses without repeating the endpoint or inventing a connection. Each step carries its index, names, incoming line, coordinates, revisit flag and point offset into the 4,365-point longitude/latitude LineString. The map highlights the current traversal up to that offset.
- Each collected or missed plate advances the HUD, results and map by one station. Lookahead for wider screens does not advance the run. Gold marks collected stations and the picker shows repeat pickup counts. Tap or hover the map, or use the arrow keys and buttons to inspect stations.
- Run `python -m unittest discover -s scripts/route` for the route audit. With the local server running, Chrome installed and Playwright Core available, `node scripts/test-game-route.cjs` checks the drawn plates, HUD, results and map through both turns in JA and EN.

## Task 16 · LOOPLINE map progress

- The header shows unique stations visited (通過駅数（重複なし）) out of `stats.covered` (149). Each station's Japanese name counts once, even on a miss. Pass 45 revisits Imamiya, so the fraction stays at 44 / 149. At 205 passes it reads 149 / 149 with the passed count shown separately.
- Stations passed (延べ通過駅数) counts all 168 plate encounters on the outbound trip, including misses and 19 revisits. Plates counts pickups. Both counters keep accumulating after a turn.
- The first plate is at the origin, so zero and one pass both show 0 km. The map sums the geometry between step offsets with the generator's haversine formula and rounds each leg to metres. It displays cumulative kilometres rounded to the nearest km against the one-way 320 km.
- Each one-way traversal is a lap. The endpoint belongs to the arriving lap. The next 167 passes return to the start without repeating the turning station. The header shows the lap and direction after the first turn. If route loading fails, LOOPLINE uses numbered plates and omits the map button.
- Run `node --test scripts/test-route-progress.mjs` with Node 22 for the progress checks. The browser test in Task 14 also checks the new header, reset, reopening and failed route requests.

## Task 17 · Shrine guardians

- The X billboard uses one torii painter for gaps of 176–255 px and 256 px or wider. Both sizes show a closed-mouth komainu on the left and an open-mouth one on the right. The wider gate adds lanterns and a sacred rope.
- With the current portrait at 390 and 768 px, each stone guardian stands 66 CSS px tall on a 39 px pedestal. The scene stays still. The existing winter flag adds snow to the gate, carvings and plinths.

## Task 18 · Animation performance

- LOOPLINE suspends drawing and the run clock when the entire strip leaves the viewport. Returning resumes at the same jump, plate and boke time. Switching tabs still pauses play until the player taps. An open route map can show the railway through its backdrop.
- Idle trains reuse opaque pixels at canvas resolution. Draw exposed edges against the live scenery to avoid rounding errors. Reset, resize, theme, language, winter and motion changes invalidate the cache. Play releases it.
- Winter street snow moves one CSS pixel down per step over the same 15-second cycle. The Kansai pins follow 420 ms clock intervals while visible and stay lit under reduced motion.
- **Fix 1** addressed winter mid-page stalls in Chrome on Windows. Traces showed the GPU process waiting in DXGI Present. When both the railway and Momotarō are out of view, the left 80 px of the snow tile varies between 96% and 100% opacity. Both slices use identical integer steps. When either canvas returns, the main slice covers the whole street again. See `personal-site-options/screens/task18/fix1/PERF-REPORT.md` for the traces and controls.
- Run `node scripts/test-game-visibility.cjs` with the same setup as the route browser test. It scrolls away for longer than a boke deadline, checks the frozen snapshot and draw count, then answers and reaches the next station. The local Task 18 report compares the three Chrome modes against `d0fa546` in `personal-site-options/screens/task18/`.

## Task 19 · LOOPLINE route map

- The dialog fills most of the phone screen and uses up to 1100 px by 85dvh on desktop. The map expands its pixel grid to match the available space.
- The header keeps the endpoints and totals. The picker and city signs use only reached stations, with the origin available from the start.
- Hold either picker button with a pointer, Enter or Space. The first step is immediate. Repetition starts after 350 ms, then speeds up from 120 to 50 ms.
- Run `node --test scripts/test-route-*.mjs` and `node scripts/test-game-route.cjs` with the Task 14 setup. The 20-version Chromium checks and screenshots are in `personal-site-options/screens/task19/`.

## Task 20 · Full LOOPLINE network

- The map draws the full route outline and paints untraveled rails grey. The traveled line goes on top so shared sections keep their color. After 168 passes the entire network stays colored on every return and later lap.
- At zero or one pass the map shows the origin marker, both arrows are disabled and the track is all grey. Only reached stations have hit targets and picker labels.
- The Task 19 tests now check track colors and arrow availability. See `personal-site-options/screens/task20/matrix.csv` for all 20 Chromium versions at 0, 25 and 205 passes.

## Task 21 · Shared site versions

- `i18n.js` supplies JA and EN interface text and generates the paired spans before the sign animation. Widgets, LOOPLINE and the map share the language lookup. Breakpoints already share the feature markup. The pavement and road form the existing footer.
- The [validation commands](RULES-AND-VALIDATION.md#validate-site-changes) check translation pairs and 40 Chromium cases, including the results map, reached stations and grey rails. The Impeccable workflow and widget refresh fallback require these checks. Keep new feature assertions in the same matrix.
- Baseline and final captures are in `personal-site-options/screens/task21/`. All 16 final pairs matched pixel for pixel with reduced motion and local X media.

## Task 23 · Per-run LOOPLINE routes

- The Task 14 walk now supplies the idle preview, station names and most of the track shapes. Five extra links in `route.json` complete the 154-link MLIT network. The generator keys stations by their unchanged Japanese names and carries the matching English names. Keep future landmarks keyed by station identity.
- `route-worker.js` builds the graph once. Every start requests a new seed and waits for a fresh route before spawning any plates. Consecutive runs use different origins. Reproduce a run with `generateRoute(buildNetwork(data), seed)` in `route-generator.js`, using the parsed route JSON and `OsakaGame.snapshot().routeSeed` from play or results.
- The header retains each run’s origin → last station reached and one-way length. The numerator counts distinct stations reached out of 149. Lap 1 goes outbound through the finish. The following plate begins 2本目 / Lap 2 in reverse on the same route, skipping the turning station. Each later bounce increments the lap. Counts and distance accumulate across laps.
- Unused links remain grey even after the outbound trip. Only reached stations appear in the picker and city labels, including the origin at zero. Each arrow dims and disables at its own limit, including during a hold.
- Seeds 0–199 covered all 149 stations, with 19–58 revisits and a median of 33. Run `node --test scripts/test-route-*.mjs` and the browser tests above. See `personal-site-options/screens/task23/` for both seeded runs across all 20 versions.

## Task 22 · LOOPLINE speed and landmarks

- The active run stays at 1× through 10 seconds, reaches 2× at 30 seconds and levels off at 4× at 60 seconds. Boke slowdowns still apply. The phone has about 347 ms of roof warning at 4× before the late-jump allowance. `pace.js` controls the ceiling and the optional station basis, which counts every pass.
- `landmarks.js` maps nine Japanese station names to pixel drawings and palette pairs. The next plate triggers the skyline art on every visit. Cached canvases vary by theme and winter. Reduced motion has no fade.
- Run `node scripts/test-game-pace.cjs` with the parity setup. An optional CSV path writes 20 perfect runs at 390 px and a station timeline. The January audit took 264–317 seconds with a median of 295.6 seconds. Fixed-speed checks through 20× include jump and walk-off boundaries. See `personal-site-options/screens/task22/` for the report and captures.

## Task 25 · Street idle motion

- `scenery.js` switches one random window at a time in each apartment group, every 4.2–6.3 seconds at night and 11–16.5 seconds at dusk. The compact gate now carries a short rope. Both gates sway the paper folds one source pixel. Where the cinema queue fits, visitors shift their weight in turn. Cats blink and streetlamps briefly dim.
- Each canvas caches its poses and copies only the changed area. Intersection and page visibility suspend timers. Enabling reduced motion restores the still scene. Existing snow, hats, game and fight clocks are unchanged.
- Keep all five idle effects active year-round when motion is enabled. Gate any winter detail on the shared `winter` class set by `motion.js` at page load. It follows the visitor’s local December–February calendar unless `?season=winter` or `?season=off` overrides it. March needs no code change. Snow stays on the gate and guardians while the paper moves. Hats belong only to LOOPLINE.
- The parity test advances only scenery timers and checks the visible pixels and styles across motion preference changes. Full pages, enlarged strips and mid-page frame timings are in `personal-site-options/screens/task25/`. Keep checking software-rendered winter at 1920 px, where the original scene already missed frames.
- **Fix 2** reproduced the off-screen flats failure at 390 px under 5× CPU throttling. Two animation frames could elapse before Chrome delivered the shrine’s exit. After scrolling, parity waits for the scenery observer’s delivered entries to agree with viewport geometry before advancing the test clock. It compares off-screen pixels and styles after every timer callback so a transient change cannot escape detection.

## Task 26 · Japanese name

- Use カラバリン ルスラン with one ordinary space in the translation, title and fallback heading. The sign keeps the heading on one line with CSS and renders spaces as nonbreaking glyphs during animation. Parity checks both names and their bounds in both seasons.
- See `personal-site-options/screens/task26/` for the sign comparisons and the 320 px fallback with JavaScript disabled.

## Task 27 · LOOPLINE results map

- The trip header and pink pin use the same current station from route progress. Zero and one pass show origin → origin. Each completed pass counts, including missed plates. Between passes and at game over the endpoint stays put. Browsing the picker leaves it unchanged.
- Lap 2 walks back from the turnaround without counting it twice. The left side stays at the run’s original origin. Restarting uses the new route’s origin. See `personal-site-options/screens/task27/` for seed 27 at 45 passes and the return at 198 passes.

## Next steps

Test the email and LINE handoffs, poster holds and animation performance on a physical phone with mobile Safari. Chromium tests intercepted the outgoing links locally.
