#!/usr/bin/env python3
"""Fetch Ruslan's Letterboxd RSS feed and write ../latest.json.

Usage: python3 scripts/update-latest.py [output.json]
Uses only the Python standard library.
"""
import json
import os
import sys
import tempfile
import urllib.request
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET

FEED = "https://letterboxd.com/saigo_takamori/rss/"
DEFAULT_OUTPUT = Path(__file__).resolve().parent.parent / "latest.json"
EPOCH = datetime.min.replace(tzinfo=timezone.utc)


def child(item, name):
    # Match local names so both http and https Letterboxd namespaces work.
    for el in item:
        if el.tag.rsplit("}", 1)[-1] == name and el.text:
            return el.text.strip()
    return ""


def latest(xml):
    root = ET.fromstring(xml)
    if root.tag != "rss" or root.find("channel") is None:
        raise ValueError("Response is not an RSS feed")
    films = []
    for index, item in enumerate(root.findall("./channel/item")):
        # Letterboxd also publishes lists; only film diary/review items have filmTitle.
        title = child(item, "filmTitle")
        url = child(item, "link")
        parsed = urlparse(url)
        if not title or parsed.scheme not in ("http", "https") or not parsed.netloc:
            continue
        try:
            published = parsedate_to_datetime(child(item, "pubDate"))
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            published = EPOCH
        films.append((published, -index, title, url))
    if not films:
        return {}
    _, _, title, url = max(films)
    return {"title": title, "url": url}


def write(output, data):
    output = Path(output)
    fd, tmp = tempfile.mkstemp(prefix=".latest-", suffix=".tmp", dir=output.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.chmod(tmp, 0o644)
        os.replace(tmp, output)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def main():
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUTPUT
    request = urllib.request.Request(
        FEED, headers={"User-Agent": "Mozilla/5.0 (compatible; personal-site-latest/1.0)"}
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            data = latest(response.read())
        write(output, data)
    except Exception as exc:
        # Keep the previous latest.json if Letterboxd is blocked or unavailable.
        print(f"Could not update {output}: {exc}", file=sys.stderr)
        return 1
    print(f"Wrote {output}: " + (data["title"] if data else "no film entries"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
