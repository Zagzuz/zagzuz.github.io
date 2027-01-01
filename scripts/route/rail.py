"""Read MLIT N02-24 GeoJSON and trace railway sections to the next station."""

from collections import defaultdict
from dataclasses import dataclass
from hashlib import sha256
from heapq import heappop, heappush
from itertools import pairwise
import json
from math import asin, cos, radians, sin, sqrt
from pathlib import Path
from zipfile import ZipFile

from network import LINES, OPERATOR

SHA256 = "504eefd4411cd0fd3ad9a50f35da2f5da07949d5144ded7630df0972f8deaac7"
Point = tuple[float, float]


@dataclass(frozen=True)
class Track:
    line: str
    points: tuple[Point, ...]
    meters: int


def distance(a, b):
    lon, lat = map(radians, a)
    x, y = map(radians, b)
    h = sin((y - lat) / 2)**2 + cos(lat) * cos(y) * sin((x - lon) / 2)**2
    return 12_742_000 * asin(sqrt(h))


def length(points):
    return round(sum(distance(a, b) for a, b in pairwise(points)))


def read_layer(archive, layer, operator, lines):
    records = defaultdict(list)
    features = json.loads(archive.read(f"UTF-8/N02-24_{layer}.geojson"))["features"]
    for feature in features:
        props = feature["properties"]
        line = props["N02_003"]
        if props["N02_004"] == operator and line in lines:
            # Remove floating-point noise from shared endpoints (about 1 cm).
            points = tuple((round(x, 7), round(y, 7))
                           for x, y in feature["geometry"]["coordinates"])
            records[line].append((props, points))
    return records


def trace(sections, platforms):
    """Yield station neighbors reached without passing another platform."""
    links = defaultdict(list)
    for _, path in sections:
        links[path[0]].append(path)
        links[path[-1]].append(path[::-1])

    for start, origin in sorted(platforms.items()):
        queue = [(0, (start,))]
        visited = set()
        while queue:
            cost, path = heappop(queue)
            end = path[-1]
            if end in visited:
                continue
            visited.add(end)
            if end != start and end in platforms:
                if platforms[end] != origin:
                    yield origin, platforms[end], path
                continue
            for section in links[end]:
                if section[-1] not in visited:
                    heappush(queue, (cost + length(section), path + section[1:]))


def build_graph(filename, lines=LINES, operator=OPERATOR):
    if sha256(Path(filename).read_bytes()).hexdigest() != SHA256:
        raise ValueError("Expected the pinned MLIT N02-24_GML.zip (SHA-256 mismatch)")
    selected = {line for line, _, _ in lines}
    with ZipFile(filename) as archive:
        stations = read_layer(archive, "Station", operator, selected)
        sections = read_layer(archive, "RailroadSection", operator, selected)

    names, groups, centers = {}, {}, {}
    platforms = defaultdict(dict)
    required = defaultdict(dict)
    for line, service, rows in lines:
        stops = []
        for row in rows.strip().splitlines():
            ja, en = row.split(maxsplit=1)
            if names.setdefault(ja, en) != en:
                raise ValueError(f"Conflicting English names for {ja}")
            stops.append(ja)
        for a, b in pairwise(stops):
            required[line][a, b] = service

    for line in sorted(selected):
        for props, path in stations[line]:
            ja, group = props["N02_005"], props["N02_005g"]
            for point in (path[0], path[-1]):
                platforms[line][point] = ja
            if ja in names:
                if groups.setdefault(ja, group) != group:
                    raise ValueError(f"Ambiguous N02 station group for {ja}")
                # One marker at the midpoint of the first platform in source order.
                centers.setdefault(ja, tuple(round((a + b) / 2, 5)
                                             for a, b in zip(path[0], path[-1])))

    graph = {ja: {} for ja in names}
    for line, pairs in required.items():
        found = set()
        for a, b, path in trace(sections[line], platforms[line]):
            if (a, b) not in pairs:
                continue
            found.add((a, b))
            shape = [centers[a]]
            for x, y in path:
                point = round(x, 5), round(y, 5)
                if shape[-1] != point:
                    shape.append(point)
            if shape[-1] != centers[b]:
                shape.append(centers[b])
            meters = length(shape)
            # Shared or parallel alignments use the shortest confirmed shape.
            if b not in graph[a] or meters < graph[a][b].meters:
                graph[a][b] = Track(pairs[a, b], tuple(shape), meters)
                graph[b][a] = Track(pairs[a, b], tuple(reversed(shape)), meters)
        if missing := pairs.keys() - found:
            raise ValueError(f"{line} has no direct track for {sorted(missing)}")
    return graph, names, centers
