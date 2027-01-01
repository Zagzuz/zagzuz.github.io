"""Run with unittest. Set N02_ZIP to include the pinned-source rebuilds."""

from itertools import pairwise
import json
import os
import tempfile
import unittest
from pathlib import Path

from generate import OUTPUT, encode, improve, render, score, shortest_paths, solve
from network import LINES
from rail import Track, build_graph, length, trace


class RoutingTests(unittest.TestCase):
    def test_trace_stops_at_station_and_ignores_crossings(self):
        a, b, c = (135, 34), (135.2, 34), (135.3, 34)
        junction, crossing = (135.05, 34), (135.1, 34)
        d, e = (135.1, 33.9), (135.1, 34.1)
        edges = [(a, junction), (b, crossing, junction), (b, c), (d, crossing, e)]
        links = {(u, v): path for u, v, path in trace(
            [(None, edge) for edge in edges], dict(zip((a, b, c, d, e), "ABCDE")))}
        self.assertEqual(set(links), set(map(tuple, ["AB", "BA", "BC", "CB", "DE", "ED"])))
        self.assertEqual(links["A", "B"], (a, junction, crossing, b))

    def test_open_two_opt_can_move_endpoints(self):
        costs = {a: {b: abs(a - b) for b in range(6)} for a in range(6)}
        order = [2, 1, 0, 3, 5, 4]
        result = improve(order, costs)
        self.assertEqual(sorted(result), list(range(6)))
        self.assertLess(score(result, costs), score(order, costs))
        self.assertEqual(score(result, costs), 5)
        self.assertEqual(improve(result, costs), result)

    def test_fewer_visits_beat_shorter_distance(self):
        short, long = Track("local", (), 1), Track("direct", (), 1000)
        graph = {"a": {"b": short, "c": long}, "b": {"a": short, "c": short},
                 "c": {"a": long, "b": short}}
        _, paths = shortest_paths(graph)
        self.assertEqual(paths["a"]["c"], ("a", "c"))

    def test_branch_expansion_and_disconnection(self):
        edge = Track("branch", (), 10)
        star = {v: {"x": edge} for v in "abc"}
        star["x"] = {v: edge for v in "abc"}
        route = solve(star)
        self.assertEqual(set(route), set(star))
        self.assertEqual(len(route), 5)
        self.assertEqual(route[1::2], ["x", "x"])
        star.update(d={"e": edge}, e={"d": edge})
        with self.assertRaisesRegex(ValueError, "Disconnected"):
            solve(star)

    def test_corrupt_archive(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "truncated.zip"
            path.write_bytes(b"PK")
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                build_graph(path)


class ArtifactTests(unittest.TestCase):
    def test_complete_route(self):
        payload = OUTPUT.read_bytes()
        self.assertLess(len(payload), 150_000)
        data = json.loads(payload)
        self.assertEqual(encode(data), payload)
        self.assertFalse(data["closed"])
        self.assertEqual(data["continuation"], "reverse")
        self.assertEqual(data["geometry"]["type"], "LineString")
        points, steps = data["geometry"]["coordinates"], data["steps"]
        expected, services = {}, set()
        for _, line, rows in LINES:
            stops = [row.split(maxsplit=1) for row in rows.strip().splitlines()]
            for ja, en in stops:
                self.assertEqual(expected.setdefault(ja, en), en)
            for (a, _), (b, _) in pairwise(stops):
                services.update([(a, b, line), (b, a, line)])

        seen = set()
        self.assertEqual(steps[0]["point"], 0)
        self.assertEqual(steps[-1]["point"], len(points) - 1)
        self.assertEqual(steps[0]["line"], steps[1]["line"])
        self.assertEqual({s["line"] for s in steps}, {line for _, line, _ in LINES})
        for i, step in enumerate(steps):
            ja = step["ja"]
            self.assertEqual(step["index"], i)
            self.assertEqual(step["en"], expected[ja])
            self.assertIs(step["revisit"], ja in seen)
            self.assertEqual(points[step["point"]], step["coordinates"])
            seen.add(ja)
        self.assertEqual(seen, expected.keys())
        self.assertEqual(len(seen), 149)
        self.assertEqual(set(data["cities"]), {"Osaka", "Kyoto", "Kobe"})
        for name, position in data["cities"].items():
            self.assertEqual(position, next(s["coordinates"] for s in steps if s["en"] == name))

        meters = 0
        links = set()
        for a, b in pairwise(steps):
            links.add(frozenset((a["ja"], b["ja"])))
            self.assertIn((a["ja"], b["ja"], b["line"]), services)
            self.assertLess(a["point"], b["point"])
            meters += length(points[a["point"]:b["point"] + 1])
        for edge in data["links"]:
            a, b = edge["a"], edge["b"]
            self.assertIn((a, b, edge["line"]), services)
            self.assertNotIn(frozenset((a, b)), links)
            links.add(frozenset((a, b)))
        self.assertEqual(links, {frozenset((a, b)) for a, b, _ in services})
        self.assertEqual(len(links), 154)
        self.assertEqual(data["stats"], dict(covered=len(seen), total=len(expected),
                                             revisits=len(steps) - len(seen), lengthMeters=meters))
        self.assertLessEqual(data["stats"]["revisits"], 19)


@unittest.skipUnless(os.getenv("N02_ZIP"), "Set N02_ZIP to the MLIT archive")
class SourceTests(unittest.TestCase):
    def test_no_jump_over_a_station(self):
        with self.assertRaisesRegex(ValueError, "no direct track"):
            build_graph(os.environ["N02_ZIP"], [("大阪環状線", "Loop", "大阪 Osaka\n桜ノ宮 Sakuranomiya")])

    def test_rebuild_and_every_leg(self):
        graph, names, centers = build_graph(os.environ["N02_ZIP"])
        self.assertEqual(sum(map(len, graph.values())), 2 * 154)
        for a, neighbors in graph.items():
            for b, edge in neighbors.items():
                self.assertEqual(edge.points, graph[b][a].points[::-1])
                self.assertEqual((edge.points[0], edge.points[-1]), (centers[a], centers[b]))
                self.assertGreater(edge.meters, 0)

        raw = OUTPUT.read_bytes()
        data = json.loads(raw)
        for link in data["links"]:
            edge = graph[link["a"]][link["b"]]
            self.assertEqual(edge.line, link["line"])
            self.assertEqual(tuple(map(tuple, link["points"])), edge.points)
        points = data["geometry"]["coordinates"]
        for a, b in pairwise(data["steps"]):
            edge = graph[a["ja"]][b["ja"]]
            self.assertEqual(edge.line, b["line"])
            shape = points[a["point"]:b["point"] + 1]
            self.assertEqual(tuple(map(tuple, shape)), edge.points)
        for _ in range(2):
            self.assertEqual(encode(render(graph, names, centers, solve(graph))), raw)


if __name__ == "__main__":
    unittest.main()
