#!/usr/bin/env python3
"""Regenerate ../data.json for the street-sign widgets.

Sources (refresh time only; the page itself makes no API calls):
  * GitHub REST API (unauthenticated): user metrics and the most recently pushed
    public repos. Forks and "butai" are excluded.
  * Letterboxd RSS: latest watched film. If the feed has no films, the existing
    film entry is kept (a marked placeholder until real data arrives).
  * Filmarks: if Letterboxd RSS has no films, the latest mark on Ruslan's public
    Filmarks page (userioFZmfK075R). One profile request. Clips (観たい) are not marks.
    If there are no marks, the existing film entry (marked placeholder) is kept.
  * X: not fetched here. The existing "x" entry in data.json is kept; it is
    filled separately.
Film images: og:image of the film page is downloaded into ../assets/ so the
site does not hotlink.

Usage: python3 scripts/refresh-data.py
Standard library only.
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
GH_USER = "Zagzuz"
EXCLUDE_REPOS = {"butai"}
EPOCH = datetime.min.replace(tzinfo=timezone.utc)

PLACEHOLDER_FILM = {
    "title": "Placeholder film",
    "year": None,
    "url": "https://boxd.it/6rS0X",
    "image": "assets/film-placeholder.svg",
    "placeholder": True,
    "source": "placeholder",
}


def get(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def load_existing():
    try:
        return json.loads(DATA.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def github():
    user = json.loads(get(f"https://api.github.com/users/{GH_USER}"))
    repos = json.loads(get(f"https://api.github.com/users/{GH_USER}/repos?sort=pushed&per_page=100"))
    kept = [r for r in repos if not r.get("fork") and r["name"].lower() not in EXCLUDE_REPOS and not r.get("private")]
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
    return {"title": title, "year": int(year) if year.isdigit() else None, "url": url, "image": None,
            "placeholder": False, "source": "letterboxd"}


FILMARKS_USER = "userioFZmfK075R"
FILMARKS_UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"}


def filmarks():
    """Latest watched mark on the public Filmarks profile, or None if there are none."""
    url = f"https://filmarks.com/users/{FILMARKS_USER}"
    req = urllib.request.Request(url, headers=FILMARKS_UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        page = r.read().decode("utf-8", "replace")
    # List view cards, newest first.
    m = re.search(
        r'<h3 class="c-content-card__title">\s*<a href="(/(?:movies|dramas|animes)/\d+)[^"]*">([^<]+)(?:<span>\((\d{4})年[^<]*\)</span>)?',
        page,
    )
    poster = None
    if m:
        path, title, year = m.group(1), html.unescape(m.group(2)).strip(), m.group(3)
        card = page[m.start(): m.start() + 6000]
        img = re.search(r'<img[^>]+src="(https://[^"]+)"', card)
        poster = html.unescape(img.group(1)) if img else None
    else:
        # Grid view, if the profile is shown that way.
        m = re.search(
            r'<h3 class="c-content-item__title">\s*<a[^>]+href="(/(?:movies|dramas|animes)/\d+)"[^>]*>([^<]+)</a>',
            page,
        )
        if not m:
            return None
        path, title, year = m.group(1), html.unescape(m.group(2)).strip(), None
        card = page[max(0, m.start() - 1500): m.start()]
        img = re.search(r'<img[^>]+src="(https://[^"]+)"[^>]*>\s*</div>\s*</a>\s*$', card)
        if not img:
            imgs = re.findall(r'<img[^>]+alt="[^"]*"[^>]+src="(https://[^"]+)"', card)
            poster = html.unescape(imgs[-1]) if imgs else None
        else:
            poster = html.unescape(img.group(1))
    if not title:
        return None
    return {
        "title": title,
        "year": int(year) if year else None,
        "url": "https://filmarks.com" + path,
        "image": None,
        "poster": poster,
        "placeholder": False,
        "source": "filmarks",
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
    if film is None:
        try:
            film = filmarks()
            if film is None:
                notes.append("Filmarks has no public marks")
        except Exception as e:
            notes.append(f"Filmarks failed: {e}")
            film = None
    if film is None:
        prev = old.get("film")
        film = prev if isinstance(prev, dict) and prev.get("title") else dict(PLACEHOLDER_FILM)
        notes.append("kept existing film entry" if prev else "using placeholder film")
    elif not film.get("image"):
        img = download_image(og_image(film["url"]))
        if not img and film.get("poster"):
            img = download_image(film["poster"])
        film["image"] = img
        if not img:
            notes.append("no film image downloaded")
    film.pop("poster", None)
    data["film"] = film

    try:
        data["github"] = github()
    except Exception as e:
        notes.append(f"GitHub failed, kept previous: {e}")
        data["github"] = old.get("github")

    data["x"] = old.get("x")  # filled separately; never overwritten here

    fd, tmp = tempfile.mkstemp(prefix=".data-", suffix=".tmp", dir=ROOT)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, DATA)
    print("wrote", DATA)
    for n in notes:
        print("note:", n)


if __name__ == "__main__":
    sys.exit(main())
