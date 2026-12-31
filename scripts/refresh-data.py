#!/usr/bin/env python3
"""Regenerate ../data.json for the street-sign widgets.

Sources (refresh time only; the page itself makes no API calls):
  * Letterboxd RSS: latest watched film. If the feed has no films, the film
    widget falls back to the Letterboxd profile link.
  * GitHub REST API: public user metrics and the most recently pushed public
    repos. Forks, private repos, "butai", and the site repo
    "zagzuz.github.io" are excluded.
  * X: not fetched here. The existing "x" entry in data.json is kept; it is
    filled separately.
Film images: og:image of the film page is downloaded into ../assets/ so the
site does not hotlink.

Usage: python3 scripts/refresh-data.py
Standard library only. Set GITHUB_TOKEN to raise the GitHub API rate limit.
"""
import html
import json
import os
import re
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data.json"
ASSETS = ROOT / "assets"
UA = {"User-Agent": "ruslan-site-refresh/1.0"}
LETTERBOXD = "https://letterboxd.com/saigo_takamori/rss/"
LETTERBOXD_PROFILE = "https://boxd.it/6rS0X"
GH_USER = "Zagzuz"
EXCLUDE_REPOS = {"butai", "zagzuz.github.io"}
EPOCH = datetime.min.replace(tzinfo=timezone.utc)

EMPTY_FILM = {
    "title": "Letterboxd",
    "year": None,
    "url": LETTERBOXD_PROFILE,
    "image": None,
    "placeholder": True,
    "source": "letterboxd",
}


def get(url, timeout=20, headers=None):
    req = urllib.request.Request(url, headers=headers or UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def github_headers():
    headers = dict(UA)
    headers["Accept"] = "application/vnd.github+json"
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def load_existing():
    try:
        return json.loads(DATA.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def github():
    headers = github_headers()
    user = json.loads(get(f"https://api.github.com/users/{GH_USER}", headers=headers))
    repos = json.loads(
        get(
            f"https://api.github.com/users/{GH_USER}/repos?sort=pushed&per_page=100",
            headers=headers,
        )
    )
    kept = [
        r
        for r in repos
        if not r.get("fork")
        and not r.get("private")
        and r["name"].lower() not in EXCLUDE_REPOS
    ]
    kept.sort(key=lambda r: r.get("pushed_at") or "", reverse=True)
    stars = sum(r.get("stargazers_count", 0) for r in kept)
    langs = []
    for r in kept:
        if r.get("language") and r["language"] not in langs:
            langs.append(r["language"])
    return {
        "url": f"https://github.com/{GH_USER}",
        "public_repos": len(kept),
        "followers": user.get("followers", 0),
        "stars": stars,
        "languages": langs[:3],
        "repos": [
            {
                "name": r["name"],
                "language": r.get("language"),
                "stars": r.get("stargazers_count", 0),
                "updated": (r.get("pushed_at") or "")[:10],
                "url": r["html_url"],
            }
            for r in kept[:3]
        ],
    }


def child(item, name):
    for el in item:
        if el.tag.rsplit("}", 1)[-1] == name and el.text:
            return el.text.strip()
    return ""


def letterboxd():
    root = ET.fromstring(get(LETTERBOXD))
    films = []
    for index, item in enumerate(root.findall("./channel/item")):
        title = child(item, "filmTitle")
        url = child(item, "link")
        if not title or not url.startswith("http"):
            continue
        try:
            published = parsedate_to_datetime(child(item, "pubDate"))
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            published = EPOCH
        films.append((published, -index, title, child(item, "filmYear"), url))
    if not films:
        return None
    _, _, title, year, url = max(films)
    return {
        "title": title,
        "year": int(year) if year.isdigit() else None,
        "url": url,
        "image": None,
        "placeholder": False,
        "source": "letterboxd",
    }


def og_image(page_url):
    try:
        page = get(page_url).decode("utf-8", "replace")
    except Exception:
        return None
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', page)
    if not m:
        m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', page)
    return html.unescape(m.group(1)) if m else None


def download_image(url):
    if not url or not url.startswith("http"):
        return None
    try:
        data = get(url)
    except Exception:
        return None
    ext = ".jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        ext = ".png"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        ext = ".webp"
    ASSETS.mkdir(exist_ok=True)
    path = ASSETS / ("film-latest" + ext)
    path.write_bytes(data)
    return "assets/" + path.name


def payload_without_generated(data):
    return {k: v for k, v in data.items() if k != "generated"}


def main():
    old = load_existing()
    notes = []
    data = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}

    film = None
    try:
        film = letterboxd()
        if film is None:
            notes.append("Letterboxd RSS has no film items")
    except Exception as e:
        notes.append(f"Letterboxd failed: {e}")
        prev = old.get("film")
        if (
            isinstance(prev, dict)
            and prev.get("source") == "letterboxd"
            and not prev.get("placeholder")
            and prev.get("title")
        ):
            film = prev
            notes.append("kept previous Letterboxd film")
    if film is None:
        film = dict(EMPTY_FILM)
        notes.append("using Letterboxd profile fallback")
    elif not film.get("placeholder") and not film.get("image"):
        img = download_image(og_image(film["url"]))
        film["image"] = img
        if not img:
            notes.append("no film image downloaded")
    data["film"] = film

    try:
        data["github"] = github()
    except Exception as e:
        notes.append(f"GitHub failed, kept previous: {e}")
        data["github"] = old.get("github")

    data["x"] = old.get("x")  # filled separately; never overwritten here

    if payload_without_generated(data) == payload_without_generated(old):
        print("unchanged", DATA)
        for n in notes:
            print("note:", n)
        return 0

    fd, tmp = tempfile.mkstemp(prefix=".data-", suffix=".tmp", dir=ROOT)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, DATA)
    print("wrote", DATA)
    for n in notes:
        print("note:", n)
    return 0


if __name__ == "__main__":
    sys.exit(main())
