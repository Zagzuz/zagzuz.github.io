# Project instructions

Read [Rules and validation](RULES-AND-VALIDATION.md) and [Project state](PROJECT-STATE.md) first. Project rules take precedence over generic UI guidance.

Implement each feature once for all widths, themes and seasons. Put paired JA and EN interface text in `i18n.js`. Extend the shared feature assertions in `scripts/test-parity.cjs` with each new feature. Both `node scripts/test-i18n.cjs` and `node scripts/test-parity.cjs` must pass before delivery.

## Division of labor

Codex on Ruslan's PC handles all hands-on site and meishi work, including code, games, styling, assets, Impeccable fixes and debugging. The supervising bot only picks tasks, writes prompts, reviews changes, checks CI and fast-forwards `main`. See “Division of labor” in the shared `codex-dev-supervision` skill.

## End of every run

Update [Project state](PROJECT-STATE.md) and append one dated line to [Progress log](PROGRESS-LOG.md) describing the outcome.
