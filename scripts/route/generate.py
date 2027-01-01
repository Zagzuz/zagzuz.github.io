"""Generate LOOPLINE's static, open walk from a local copy of N02-24."""

import argparse
from heapq import heappop, heappush
from itertools import pairwise
import json
from pathlib import Path
from random import Random

from network import SEED
from rail import build_graph

OUTPUT = Path(__file__).resolve().parents[2] / "route.json"
CREDIT = {
    "ja": "出典：国土交通省「国土数値情報（鉄道データ N02-24）」を加工して作成",
    "en": "Adapted from National Land Numerical Information (Railway N02-24), MLIT Japan.",
    "source": "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html",
    "license": "https://creativecommons.org/licenses/by/4.0/",
}


def shortest_paths(graph):
    """Minimize hops first, then meters. Keep the expansion for every pair."""
    if len(graph) < 2 or not all(graph.values()):
        raise ValueError("Need at least two stations and no isolated stops")
    # Every simple path has fewer than n edges. Even n such paths together
    # cannot trade one extra station visit for a saving in meters.
    n = len(graph)
    unit = 1 + n * n * max(t.meters for edges in graph.values() for t in edges.values())
    costs, paths = {}, {}
    for start in sorted(graph):
        costs[start], paths[start] = {}, {}
        queue = [(0, (start,))]
        while queue:
            cost, path = heappop(queue)
            a = path[-1]
            if a in costs[start]:
                continue
            costs[start][a] = cost
            paths[start][a] = path
            for b, track in graph[a].items():
                if b not in costs[start]:
                    heappush(queue, (cost + unit + track.meters, path + (b,)))
        if len(costs[start]) != n:
            missing = sorted(graph.keys() - costs[start].keys())
            raise ValueError(f"Disconnected stations from {start}: {missing}")
    return costs, paths


def score(order, costs):
    return sum(costs[a][b] for a, b in pairwise(order))


def improve(order, costs):
    """Best-improvement open 2-opt. Prefix and suffix reversals move the ends."""
    order = order.copy()
    n = len(order)
    while True:
        best = 0
        for i in range(n - 1):
            a = order[i - 1]
            b = order[i]
            for j in range(i + 1, n):
                c = order[j]
                delta = costs[a][c] - costs[a][b] if i else 0
                if j + 1 < n:
                    d = order[j + 1]
                    delta += costs[b][d] - costs[c][d]
                if delta < best:
                    best, left, right = delta, i, j + 1
        if best == 0:
            return order
        order[left:right] = reversed(order[left:right])


def solve(graph):
    costs, paths = shortest_paths(graph)
    starts = sorted(graph)
    Random(SEED).shuffle(starts)
    # Try branch termini first. They can save an entire return trip.
    starts.sort(key=lambda a: len(graph[a]) != 1)
    orders = []
    for start in starts[:16]:
        order = [start]
        remaining = set(graph) - {start}
        while remaining:
            a = order[-1]
            b = min(remaining, key=lambda v: (costs[a][v], v))
            order.append(b)
            remaining.remove(b)
        orders.append(improve(order, costs))
    best = min(orders, key=lambda order: score(order, costs))
    walk = [best[0]]
    for a, b in pairwise(best):
        walk.extend(paths[a][b][1:])
    return walk


def render(graph, names, centers, walk):
    steps, seen = [], set()
    geometry = [centers[walk[0]]]
    meters = 0
    for i, station in enumerate(walk):
        if i:
            track = graph[walk[i - 1]][station]
            geometry.extend(track.points[1:])
            meters += track.meters
        else:
            track = graph[station][walk[1]]
        steps.append(dict(index=i, ja=station, en=names[station], line=track.line,
                          coordinates=centers[station], revisit=station in seen,
                          point=len(geometry) - 1))
        seen.add(station)
    if seen != graph.keys():
        raise ValueError("Incomplete walk")
    # Reuse the reference walk's shapes. Ship only missing undirected links.
    used = {frozenset(pair) for pair in pairwise(walk)}
    links = [dict(a=a, b=b, line=track.line, points=track.points)
             for a in sorted(graph) for b, track in sorted(graph[a].items())
             if a < b and frozenset((a, b)) not in used]
    return dict(version=1, closed=False, continuation="reverse", credit=CREDIT, steps=steps,
                links=links,
                geometry=dict(type="LineString", coordinates=geometry),
                cities={names[k]: centers[k] for k in ("大阪", "京都", "神戸")},
                stats=dict(covered=len(seen), total=len(graph), revisits=len(walk) - len(seen),
                           lengthMeters=meters))


def encode(data):
    # No line endings for Git to translate on Windows checkouts.
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="N02-24_GML.zip")
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()
    graph, names, centers = build_graph(args.archive)
    data = render(graph, names, centers, solve(graph))
    payload = encode(data)
    if len(payload) > 150_000:
        raise ValueError(f"Route too large: {len(payload)} bytes")
    args.out.write_bytes(payload)
    print(data["stats"], len(payload), "bytes")
