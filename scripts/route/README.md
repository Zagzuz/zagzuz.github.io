# LOOPLINE route

`route.json` stores the network compactly. Its reference walk runs from
西明石 (Nishi-Akashi) to 平城山 (Narayama) via Kobe, Osaka and Kyoto.
It visits 149 of 149 stations in 168 steps, with 19 revisits and about
320.1 km of mapped travel. A walk can change trains or reverse at a
station. It makes no claim about timetables or through service.

## Browser runs

The reference walk supplies the idle preview and 149 distinct rail links.
The five additional shapes in `links` complete the 154-link graph. Each
shape joins stations `a` and `b` by Japanese name and includes both endpoints.
The worker computes minimum-hop paths once by breadth-first search. For
each seed it tries eight nearest-neighbor orders with randomized ties
and a fixed random origin. Open 2-opt removes hops, then the shortest
candidate expands to individual rail segments. This heuristic prioritizes
coverage and revisit count. The map draws unused links separately in grey.

Read `OsakaGame.snapshot().routeSeed` during play or on the results screen.
To replay the generated steps with Node 22 from the repository root, replace
the example seed in this command.

```powershell
node -e 'const {buildNetwork,generateRoute}=require("./route-generator.js"); console.log(generateRoute(buildNetwork(require("./route.json")),2).steps)'
```

Run `node --test scripts/test-route-*.mjs` to audit seeds 0 through 199,
including rail shapes, distances, repeated stations and lap boundaries.

## Data and credit

[MLIT National Land Numerical Information, Railway N02-24](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html)
covers passenger rail as of **2024-12-31**. The Station and RailroadSection
GeoJSON layers provide Japanese names, station groups, platform locations
and rail geometry. MLIT licenses this edition under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
Credit the source, link the licence and disclose adaptation. The licence
does not prescribe a single wording. Use these exact linked credits on the map.

- JA　出典：[国土交通省「国土数値情報（鉄道データ N02-24）」](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html)を加工して作成 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- EN　Adapted from [National Land Numerical Information (Railway N02-24), MLIT Japan](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html). · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The JSON includes both strings and URLs in `credit`. Link the localized
string to `credit.source` and append a **CC BY 4.0** link to `credit.license`.
Adaptations include subsetting, joining platforms, coordinate rounding,
English labels, ordering and distance calculations.

N02 has no English field. The local romanizations in `network.py` retain the
19 existing LOOPLINE labels. Readings and local stopping patterns were
checked against [JR West's station numbering map, 2023-03-18](https://www.westjr.co.jp/global/en/howto/howtosign/ubn.pdf).
The map artwork is not part of the build or distribution.

## Rebuild

Use Python 3.10+ with the standard library. From the repository root in
PowerShell, fetch the national archive once outside the checkout.

```powershell
$env:N02_ZIP = Join-Path $env:TEMP 'N02-24_GML.zip'
curl.exe -fSL https://nlftp.mlit.go.jp/ksj/gml/data/N02/N02-24/N02-24_GML.zip -o $env:N02_ZIP
```

Everything below runs offline. The generator verifies the archive SHA-256
in `rail.py` before opening it. A replacement release needs a data review.

```powershell
python scripts/route/generate.py $env:N02_ZIP
python scripts/route/generate.py $env:N02_ZIP --out "$env:TEMP/route-copy.json"
Get-FileHash route.json,"$env:TEMP/route-copy.json"
python -m unittest discover -s scripts/route -v
```

Without `N02_ZIP`, the two archive tests skip. The remaining tests still
audit every shipped step, station label, service, revisit and length.

## Network and search

Edit `OPERATOR`, `LINES` and `SEED` in `network.py`. Each block gives the
N02 line name, passenger service and local stops with English labels.
The stop lists define the service boundaries and exclude bypasses. They
do not define the order of play. Keep station names unique across distinct
station groups and update the coverage assertions when changing scope.

- Osaka Loop includes the complete ring. JR Yumesaki is the Sakurajima
  branch from Nishikujo.
- JR Kyoto and JR Kobe use the Tokaido and Sanyo sections from Kyoto
  through Osaka and Kobe to Nishi-Akashi.
- JR Tozai links Amagasaki and Kyobashi. Osaka Higashi uses Shin-Osaka
  to Kyuhoji. Gakkentoshi uses the Katamachi line to Kizu.
- Nara and Yamatoji connect Kyoto and JR-Namba through Kizu and Nara,
  providing alternatives to retracing the Gakkentoshi line. Sagano runs
  to Kameoka to include western Kyoto and Arashiyama. Returning from
  this branch accounts for ten revisits.

For each railway line, the generator joins section endpoints rounded to
seven decimals, follows connected sections and stops at **any** platform
endpoint. Crossing tracks do not create a transfer. Every configured hop
must have such a trace. Station names must agree on the N02 group ID.
Shared links use the shortest confirmed shape. A station marker is the
midpoint between the ends of one platform. Short connectors from the
marker to platform ends approximate movement within the station.

Dijkstra finds minimum-hop paths with meters as the tie-breaker. With full
coverage, each extra hop adds one revisit. Sixteen seeded nearest-neighbor
starts favor termini. Best-improvement 2-opt reverses subsequences until
none improves the score, including reversals that change the endpoints.
The best order expands back to individual rail hops. This is a heuristic
without an optimality guarantee. Length sums the per-leg rounded great-circle
distances along the emitted geometry, including repeated sections.

## Walk format

- Use one zero-based step counter for the plates, board, count and map.
  `steps[i]` contains `index`, `ja`, `en`, `line`, `coordinates`, `revisit` and
  `point`. The line is the incoming service, with the first departure at
  index 0. The flag counts visits after the first in the forward walk.
- `geometry` is a GeoJSON LineString in travel order. All coordinates use
  [longitude, latitude] in degrees, rounded to five decimals. The leg from
  i to i+1 is `geometry.coordinates.slice(steps[i].point, steps[i+1].point + 1)`.
  The same offsets can highlight a prefix. `cities` maps Osaka, Kyoto
  and Kobe to their marker coordinates.
- `stats` contains `covered`, `total`, `revisits` and `lengthMeters`.
  For `closed: false` and `continuation: "reverse"`, bounce at each end.
  Keep the running count increasing and reflect only the lookup index.

```js
const last = route.steps.length - 1
const phase = count % (2 * last)
const i = phase <= last ? phase : 2 * last - phase
const step = route.steps[i]
```

This gives 166, 167, 166 and later 1, 0, 1 without a jump or duplicate
endpoint. When moving backward, reverse the leg geometry and use the
higher index's line for that leg. Every visit beyond the first traversal
is a revisit if tracking unique stations over the whole run.
