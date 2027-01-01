# Rules and validation

## Versions

- Site languages — Japanese (JA) and English (EN).
- Site widths — phone 390, tablet 768, desktop 1280, 1440 and 1920 CSS px.
- Site themes — light (dusk) and dark (night).
- Site seasons — force both `?season=winter` and `?season=off` for each of the 20 versions.
- Future meishi — front and back.

Land every change in all versions in the same task. A missing version fails the check. Keep content, features, links and interactions equivalent. Layouts can stack, artwork can scale and decorative props can thin out where space is tight. Include both meishi sides once they exist.

## Keep the site personal

People often arrive from Ruslan's meishi QR code. Follow [PRODUCT.md](PRODUCT.md). Keep the copy short and personal. Leave out company names and company titles. Keep the occupation Ruslan approved in the intro, “仕事：ソフトウェアエンジニア” in JA and “Job: Software engineer” in EN. Never invent facts or metrics.

- Serve plain HTML, CSS and JavaScript with no framework or build step.
- Start in Japanese at `/`. Show only カラバリン・ルスラン in JA and only Ruslan Karabalin after switching to EN. Never display both names together. The glowing sign contains the name alone.
- Keep butai on the scaffold as coming soon, with no link.
- Maintain the three recent watches manually in `data.json` with `films.source` set to `override`. Letterboxd blocks automated access to the watched list. Keep each poster, year, `title_ja`, `title_en`, `filmarks` and `letterboxd` together. JA posters open Filmarks and EN posters open Letterboxd.
- The supervising bot runs “Site X widget refresh” on Mondays around 09:00 (Asia/Almaty), separately from the daily refresh. It checks @zagzuz and uses Codex to update the `x` entry in `data.json` only when there is a newer original post. Update the original `text` and its translation (`text_en` or `text_ja`) together.
- Exclude this site from the GitHub terminal.

## Preserve the Osaka street

For UI work follow the shared `deslop-ui` skill at `/home/box/agent-data/workflows/deslop-ui/SKILL.md`. Project rules win. Keep the street itself as the interface. Give content room first, remove redundant labels and fill only measured gaps with scenery. Keep the cinema, scaffold, terminal, billboard and post box recognizable and usable.

- Light mode is dusk and dark mode is night. Preserve neon glow, flashy motion and LOOPLINE in the railway strip with boke/tsukkomi events.
- Scale pixel art by whole numbers for crisp edges. Give decorations `pointer-events: none` and keep them out of keyboard navigation. Respect `prefers-reduced-motion` with a still scene for decorative loops.
- [.impeccable/config.json](.impeccable/config.json) allows intentional neon and sky glow, pixel shadows, stripes and grids, post-box shading and the terminal caret. Inline comments in `index.html` explain two contrast readings and the edge-to-edge canvas. Recheck the reasons when changing those elements.

## Shared features and translations

Build each feature once. Use responsive CSS for layout, system colors for dusk and night and the winter flag for seasonal art. Put each interface string in a named `{ja, en}` pair in `i18n.js`. For static text, use a single `span.ja` template with `data-copy` on its text fields. Keep the Japanese fallback in sync. The script creates the English variant before the sign animation starts. In scripts use `i18n.tr(key)`. Keep film and post content, dialogue and station names with their bilingual JSON records.

Add a visibility and behavior assertion for each new feature to `scripts/test-parity.cjs`. Document intentional differences in the assertion. The map may name the destination in its header while the picker and city labels reveal only reached stations.

## Validate site changes

1. Run `node scripts/test-i18n.cjs` from the root. With Chrome installed and `playwright-core@1.66.1` available to Node 22, serve the root with `python -m http.server 8000 --bind 127.0.0.1` and run `node scripts/test-parity.cjs` in another terminal. Both tests must pass. The latter prints the 40-case matrix using fresh contexts, language round trips and both seasons. The Impeccable workflow runs both tests on pushes including dev and main.
2. Wait for widget data, images and fonts. Check the visible name, localized text, links and unlinked butai. Verify `document.documentElement.scrollWidth <= innerWidth`, inspect for overlaps and confirm decorations leave links and game controls clickable. Check the console for errors and ResizeObserver loops.
3. Hover and keyboard-focus each poster, then emulate touch and hold for 450 ms. Verify localized title/year, accessible names, ordinary tap navigation and the destination host. Smoke-test LOOPLINE. Repeat motion checks with `reducedMotion: 'reduce'` and verify a still Momotaro standoff. For animation changes check off-screen and hidden-tab pauses and the loop boundary.
4. For adaptive layout changes exercise short and long text-only posts, a landscape photo and the current portrait using local fixtures. Keep fixtures out of commits.
5. Save Playwright screenshots outside the repo in `C:\Users\heckf\Documents\personal-site-options\screens\taskN\`, replacing N with the task number. Identify width, language, theme and interaction in filenames.

## Check and deliver on dev

Run both [Impeccable workflow](.github/workflows/impeccable.yml) checks from the root with Node 22 in PowerShell.

```powershell
$env:IMPECCABLE_OFFLINE = '1'
$env:DO_NOT_TRACK = '1'
$env:IMPECCABLE_NO_UPDATE_CHECK = '1'
npx --yes impeccable@4.13.22 detect --github .
npx --yes impeccable@4.13.22 detect --report-unused-ignores .
```

Require exit 0 for each. Investigate new findings and stale waivers. Tasks 1–3 reported one existing animation advisory.

Work on `dev`. Review `git diff --cached --check` and the staged diff. Commit only relevant files using Conventional Commits with a full `Changes:` body. Push with `git push origin dev` when authorized. Match the Impeccable run to the pushed commit with `gh run list --workflow impeccable.yml --branch dev --commit (git rev-parse HEAD)` and check `gh run watch <run-id> --exit-status`. Only after green CI may the supervisor fast-forward `main` to the checked revision. Never merge divergent history or force-push.
