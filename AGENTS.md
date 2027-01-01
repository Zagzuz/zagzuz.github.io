# Project rules

Ruslan's personal website. These rules WIN over generic UI rules, including the shared skill below.

- Static and tiny: plain HTML/CSS/JS, no framework, no build step.
- Japanese is the default (`/`); an EN toggle switches language. Never show both names on one page: JA カラバリン・ルスラン, EN Ruslan Karabalin. The sign shows only the name.
- Personal, not business-like. No titles (no job titles, no company titles).
- Minimal content; no invented facts or metrics.

## Division of labor

Codex on Ruslan's PC does all hands-on work on this site and the meishi, including code, game development, styling, assets, Impeccable fixes, and debugging.
The supervising bot only picks tasks, writes prompts, reviews changes, checks CI, and fast-forwards `main`.
See “Division of labor” in the shared `codex-dev-supervision` skill for the full rule.

## Deliberate design choices (keep them)

- Pixel-art Osaka street scene, with the street widgets (cinema, butai scaffold, GitHub terminal, X billboard, post box).
- Neon name sign with glow.
- Flashy motion.
- LOOPLINE game in the railway strip, with boke/tsukkomi events.
- Light mode is dusk, dark mode is night.

For any UI work, follow the shared skill `deslop-ui` (/home/box/agent-data/workflows/deslop-ui/SKILL.md); project rules win over it.
