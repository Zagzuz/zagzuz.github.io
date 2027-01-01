#!/usr/bin/env python3
"""Regenerate ../data.json for the street-sign widgets.

Sources (refresh time only; the page itself makes no API calls):
  * Letterboxd RSS: the latest watched films, when the feed has entries.
    If it has none, the latest marks are read from the public Filmarks page.
  * GitHub REST API: public user metrics and the most recently pushed public
    repos. Forks, private repos, "butai", and the site repo
    "zagzuz.github.io" are excluded.
  * X: not fetched here. The existing "x" entry in data.json is kept; it is
    filled separately.
Film posters are downloaded into ../assets/ so the site does not hotlink.
Filmarks is fetched politely: one profile page, then one page per film, with
a pause between requests. The refresh workflow runs once a day.

Usage: python3 scripts/refresh-data.py
Standard library only. Set GITHUB_TOKEN to raise the GitHub API rate limit.
"""
import html
import json
import os
import re
import sys
import tempfile
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data.json"
ASSETS = ROOT / "assets"
UA = {"User-Agent": "ruslan-site-refresh/1.0 (+https://zagzuz.github.io)"}
LETTERBOXD = "https://letterboxd.com/saigo_takamori/rss/"
LETTERBOXD_PROFILE = "https://boxd.it/6rS0X"
FILMARKS_PROFILE = "https://filmarks.com/users/userioFZmfK075R"
GH_USER = "Zagzuz"
EXCLUDE_REPOS = {"butai", "zagzuz.github.io"}
EPOCH = datetime.min.replace(tzinfo=timezone.utc)
FILM_COUNT = 3
PAUSE = 1.2

EMPTY_FILMS = {
    "source": "none",
    "placeholder": True,
    "items": [],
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
        year = child(item, "filmYear")
        films.append((published, -index, title, int(year) if year.isdigit() else None, url))
    films.sort(reverse=True)
    items = []
    for _, _, title, year, url in films[:FILM_COUNT]:
        items.append({
            "title": title,
            "title_ja": title,
            "title_en": title,
            "year": year,
            "letterboxd": url,
            "filmarks": "https://filmarks.com/search/movies?q=" + urllib.parse.quote(title),
            "image": None,
            "poster_url": og_image(url),
        })
        time.sleep(PAUSE)
    return items


def filmarks():
    page = get(FILMARKS_PROFILE).decode("utf-8", "replace")
    items = []
    seen = set()
    for match in re.finditer(
        r'<a class="c-content__jacket" href="/movies/(\d+)[^"]*">\s*'
        r'<img[^>]+src="([^"]+)"',
        page,
    ):
        movie_id, poster = match.group(1), html.unescape(match.group(2))
        if movie_id in seen:
            continue
        seen.add(movie_id)
        card = page[max(0, match.start() - 900):match.start()]
        title_match = re.search(
            r'href="/movies/' + movie_id + r'[^"]*">([^<]+)<span>\((\d{4})年',
            card,
        )
        title_ja = html.unescape(title_match.group(1)).strip() if title_match else ""
        year = int(title_match.group(2)) if title_match else None
        if not title_ja:
            alt = re.search(r'alt="([^"]+)"', match.group(0))
            title_ja = html.unescape(alt.group(1)).strip() if alt else ""
        if not title_ja:
            continue
        items.append({
            "id": movie_id,
            "title_ja": title_ja,
            "year": year,
            "filmarks": f"https://filmarks.com/movies/{movie_id}",
            "poster_url": poster,
        })
        if len(items) >= FILM_COUNT:
            break
    for item in items:
        time.sleep(PAUSE)
        title_en = filmarks_original(item["filmarks"]) or item["title_ja"]
        item["title_en"] = title_en
        item["title"] = item["title_ja"]
        item["letterboxd"] = (
            "https://letterboxd.com/search/films/"
            + urllib.parse.quote(title_en)
            + "/"
        )
        item["image"] = None
    return items


def filmarks_original(url):
    try:
        page = get(url).decode("utf-8", "replace")
    except Exception:
        return None
    match = re.search(
        r'class="p-content-detail__original">([^<]+)<',
        page,
    )
    if not match:
        return None
    title = html.unescape(match.group(1)).strip()
    if not title:
        return None
    # Filmarks sometimes stores "original／ENGLISH". Prefer the Latin title.
    parts = [part.strip() for part in re.split(r"[／/]", title) if part.strip()]
    latin = [part for part in parts if re.search(r"[A-Za-z]", part)]
    if latin and (len(parts) > 1 or not re.search(r"[\u3040-\u30ff\u4e00-\u9fff]", title)):
        return latin[-1]
    return title


def og_image(page_url):
    try:
        page = get(page_url).decode("utf-8", "replace")
    except Exception:
        return None
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', page)
    if not m:
        m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', page)
    return html.unescape(m.group(1)) if m else None


def download_image(url, name):
    if not url or not url.startswith("http"):
        return None
    try:
        data = get(url)
    except Exception:
        return None
    if len(data) < 32 or len(data) > 1_500_000:
        return None
    ext = ".jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        ext = ".png"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        ext = ".webp"
    elif data[:3] != b"\xff\xd8\xff":
        return None
    ASSETS.mkdir(exist_ok=True)
    path = ASSETS / (name + ext)
    path.write_bytes(data)
    return "assets/" + path.name


def save_posters(items):
    kept = []
    for index, item in enumerate(items, start=1):
        poster = item.pop("poster_url", None)
        item.pop("id", None)
        local = download_image(poster, f"film-{index}")
        item["image"] = local
        kept.append(item)
        time.sleep(0.4)
    return kept


def previous_films(old):
    films = old.get("films")
    if isinstance(films, dict) and isinstance(films.get("items"), list) and films["items"]:
        return films
    film = old.get("film")
    if isinstance(film, dict) and film.get("title") and not film.get("placeholder"):
        return {"source": film.get("source") or "letterboxd", "placeholder": False, "items": [film]}
    return None


def payload_without_generated(data):
    return {k: v for k, v in data.items() if k != "generated"}


def main():
    old = load_existing()
    notes = []
    data = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}

    films = None
    source = None
    try:
        items = letterboxd()
        if items:
            films = items
            source = "letterboxd"
        else:
            notes.append("Letterboxd RSS has no film items")
    except Exception as e:
        notes.append(f"Letterboxd failed: {e}")

    if not films:
        try:
            items = filmarks()
            if items:
                films = items
                source = "filmarks"
            else:
                notes.append("Filmarks page has no film marks")
        except Exception as e:
            notes.append(f"Filmarks failed: {e}")

    if films:
        films = save_posters(films)
        data["films"] = {"source": source, "placeholder": False, "items": films}
        missing = [item["title"] for item in films if not item.get("image")]
        if missing:
            notes.append("no poster downloaded for: " + ", ".join(missing))
    else:
        kept = previous_films(old)
        if kept:
            data["films"] = kept
            notes.append("kept previous films")
        else:
            data["films"] = dict(EMPTY_FILMS)
            notes.append("using empty film fallback")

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
