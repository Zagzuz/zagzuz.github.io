#!/usr/bin/env python3
"""Regenerate ../data.json for the street-sign widgets.

Sources (refresh time only; the page itself makes no API calls):
  * Cinema films: a manual override in data.json is kept as-is. The daily
    refresh never replaces it with Filmarks mark order. Letterboxd diary RSS
    is used only when there is no override, and only for entries that have a
    watchedDate.
  * Filmarks search: for each Letterboxd film, find the Filmarks page by
    title, original title, and year, and keep the match only when the year
    agrees. Successful matches are cached in data.json.
  * GitHub REST API: public user metrics and the most recently pushed public
    repos. Forks, private repos, "butai", and the site repo
    "zagzuz.github.io" are excluded.
  * X: not fetched here. The existing "x" entry in data.json is kept; it is
    filled separately.
Film posters are downloaded into ../assets/ so the site does not hotlink.
Filmarks is fetched politely, with a pause between requests. The refresh
workflow runs once a day.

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
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data.json"
ASSETS = ROOT / "assets"
UA = {"User-Agent": "ruslan-site-refresh/1.0 (+https://zagzuz.github.io)"}
LETTERBOXD = "https://letterboxd.com/saigo_takamori/rss/"
GH_USER = "Zagzuz"
EXCLUDE_REPOS = {"butai", "zagzuz.github.io"}
FILM_COUNT = 3
PAUSE = 1.2

EMPTY_FILMS = {
    "source": "letterboxd",
    "placeholder": True,
    "items": [],
}
FILMARKS_SEARCH = "https://filmarks.com/search/movies?q="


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


def parse_watched_date(value):
    if not value or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return None


def letterboxd_film_url(entry_url):
    match = re.search(r"letterboxd\.com/(?:[^/]+/)?film/([^/]+)/?", entry_url)
    if match:
        return "https://letterboxd.com/film/" + match.group(1) + "/"
    return entry_url


def letterboxd():
    """Return diary films sorted by watchedDate. Entries without that date are ignored."""
    root = ET.fromstring(get(LETTERBOXD))
    films = []
    for index, item in enumerate(root.findall("./channel/item")):
        title = child(item, "filmTitle")
        url = child(item, "link")
        watched = parse_watched_date(child(item, "watchedDate"))
        if not title or not url.startswith("http") or watched is None:
            continue
        year = child(item, "filmYear")
        films.append((watched, -index, title, int(year) if year.isdigit() else None, url))
    films.sort(reverse=True)
    items = []
    for watched, _, title, year, url in films[:FILM_COUNT]:
        film_url = letterboxd_film_url(url)
        items.append({
            "title": title,
            "title_ja": title,
            "title_en": title,
            "year": year,
            "watched": watched.isoformat(),
            "letterboxd": film_url,
            "filmarks": None,
            "image": None,
            "poster_url": None,
        })
    return items


def norm_title(value):
    text = html.unescape(value or "").casefold()
    text = text.replace("…", " ").replace("...", " ")
    text = re.sub(r"[^\w\s]", " ", text, flags=re.UNICODE)
    return re.sub(r"\s+", " ", text).strip()


def titles_match(left, right):
    a, b = norm_title(left), norm_title(right)
    if not a or not b:
        return False
    if a == b:
        return True
    shorter, longer = (a, b) if len(a) <= len(b) else (b, a)
    return len(shorter) >= 8 and shorter in longer


def match_key(title, year):
    return f"{norm_title(title)}|{year or ''}"


def letterboxd_names(film_url, fallback_title):
    names = [fallback_title]
    poster = None
    try:
        page = get(film_url).decode("utf-8", "replace")
    except Exception:
        return names, poster
    poster = None
    block = re.search(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
    if block:
        raw = block.group(1)
        raw = raw.replace("/* <![CDATA[ */", "").replace("/* ]]> */", "").strip()
        try:
            data = json.loads(raw)
        except ValueError:
            data = {}
        if isinstance(data, dict):
            if isinstance(data.get("name"), str) and data["name"].strip():
                names.append(data["name"].strip())
            alt = data.get("alternateName")
            if isinstance(alt, str) and alt.strip():
                names.append(alt.strip())
            elif isinstance(alt, list):
                names.extend(str(item).strip() for item in alt if str(item).strip())
            if isinstance(data.get("image"), str):
                poster = data["image"]
    if not poster:
        poster = og_image_from(page)
    # Keep order, drop duplicates.
    unique = []
    for name in names:
        if name and name not in unique:
            unique.append(name)
    return unique, poster


def og_image_from(page):
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', page)
    if not m:
        m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', page)
    return html.unescape(m.group(1)) if m else None


def filmarks_search_ids(query):
    page = get(FILMARKS_SEARCH + urllib.parse.quote(query)).decode("utf-8", "replace")
    ids = []
    seen = set()
    for match in re.finditer(r"movie_id&quot;:(\d+)", page):
        movie_id = match.group(1)
        if movie_id not in seen:
            seen.add(movie_id)
            ids.append(movie_id)
        if len(ids) >= 8:
            break
    return ids


def filmarks_movie(movie_id):
    url = f"https://filmarks.com/movies/{movie_id}"
    page = get(url).decode("utf-8", "replace")
    title_ja = ""
    heading = re.search(r"<title>([^<|]+)", page)
    if heading:
        title_ja = html.unescape(heading.group(1)).split(" - ")[0].strip()
    original = ""
    match = re.search(r'class="p-content-detail__original">([^<]+)<', page)
    if match:
        original = html.unescape(match.group(1)).strip()
        parts = [part.strip() for part in re.split(r"[／/]", original) if part.strip()]
        latin = [part for part in parts if re.search(r"[A-Za-z]", part)]
        if latin and (len(parts) > 1 or not re.search(r"[\u3040-\u30ff\u4e00-\u9fff]", original)):
            original = latin[-1]
    year = None
    year_match = re.search(r"/list/year/\d+s/(\d{4})", page)
    if not year_match:
        year_match = re.search(r"(\d{4})年(?:</a>)?製作の映画", page)
    if year_match:
        year = int(year_match.group(1))
    poster = None
    jacket = re.search(
        r'class="[^"]*c2-poster[^"]*"[\s\S]{0,400}?src="([^"]+)"',
        page,
    )
    if jacket:
        poster = html.unescape(jacket.group(1))
    if not poster:
        poster = og_image_from(page)
    return {
        "title_ja": title_ja,
        "title_en": original or title_ja,
        "year": year,
        "filmarks": url,
        "poster_url": poster,
    }


def cached_match(cache, title, year):
    if not isinstance(cache, dict):
        return None
    hit = cache.get(match_key(title, year))
    if isinstance(hit, dict) and isinstance(hit.get("filmarks"), str) and hit["filmarks"].startswith("https://filmarks.com/movies/"):
        if year is None or hit.get("year") == year:
            return hit
    return None


def find_filmarks(title, year, names):
    queries = []
    for name in names:
        if name and name not in queries:
            queries.append(name)
        if year and name:
            tagged = f"{name} {year}"
            if tagged not in queries:
                queries.append(tagged)
    wanted = [name for name in names if name]
    for query in queries:
        time.sleep(PAUSE)
        try:
            ids = filmarks_search_ids(query)
        except Exception:
            continue
        for movie_id in ids:
            time.sleep(PAUSE)
            try:
                movie = filmarks_movie(movie_id)
            except Exception:
                continue
            if year is not None and movie.get("year") != year:
                continue
            candidates = [movie.get("title_ja"), movie.get("title_en")]
            if any(titles_match(want, got) for want in wanted for got in candidates):
                return movie
    return None


def attach_filmarks(items, cache):
    cache = dict(cache) if isinstance(cache, dict) else {}
    for item in items:
        hit = cached_match(cache, item["title_en"], item.get("year"))
        lb_poster = None
        if not hit:
            names, lb_poster = letterboxd_names(item["letterboxd"], item["title_en"])
            time.sleep(PAUSE)
            for name in names:
                hit = cached_match(cache, name, item.get("year"))
                if hit:
                    break
            if not hit:
                hit = find_filmarks(item["title_en"], item.get("year"), names)
                if hit:
                    cache[match_key(item["title_en"], item.get("year"))] = {
                        "title_ja": hit.get("title_ja"),
                        "title_en": hit.get("title_en"),
                        "year": hit.get("year"),
                        "filmarks": hit.get("filmarks"),
                        "poster_url": hit.get("poster_url"),
                    }
        if hit:
            item["title_ja"] = hit.get("title_ja") or item["title_ja"]
            item["title"] = item["title_ja"]
            item["filmarks"] = hit.get("filmarks")
            item["poster_url"] = hit.get("poster_url") or lb_poster
        else:
            item["filmarks"] = None
            item["poster_url"] = lb_poster or og_image(item["letterboxd"])
            item["title"] = item["title_en"]
    return items, cache


def og_image(page_url):
    try:
        page = get(page_url).decode("utf-8", "replace")
    except Exception:
        return None
    return og_image_from(page)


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


def clear_film_posters():
    if not ASSETS.exists():
        return
    for path in ASSETS.glob("film-*.*"):
        if path.name != "film-placeholder.svg":
            path.unlink()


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


def override_films(old):
    films = old.get("films")
    if (
        isinstance(films, dict)
        and films.get("source") == "override"
        and isinstance(films.get("items"), list)
        and films["items"]
    ):
        return films
    return None


def previous_films(old):
    films = old.get("films")
    if (
        isinstance(films, dict)
        and films.get("source") == "letterboxd"
        and isinstance(films.get("items"), list)
        and films["items"]
        and all(isinstance(item, dict) and item.get("watched") for item in films["items"])
    ):
        return films
    return None


def payload_without_generated(data):
    return {k: v for k, v in data.items() if k != "generated"}


def main():
    old = load_existing()
    notes = []
    data = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}

    films = None
    rss_ok = False
    cache = old.get("film_matches") if isinstance(old.get("film_matches"), dict) else {}
    kept_override = override_films(old)
    if kept_override:
        data["films"] = kept_override
        notes.append("kept manual film override")
    else:
        try:
            items = letterboxd()
            rss_ok = True
            if items:
                films = items
            else:
                notes.append("Letterboxd RSS has no diary entries with a watchedDate")
        except Exception as e:
            notes.append(f"Letterboxd failed: {e}")

    if kept_override:
        if cache:
            data["film_matches"] = cache
    elif films:
        try:
            films, cache = attach_filmarks(films, cache)
        except Exception as e:
            notes.append(f"Filmarks match failed: {e}")
        films = save_posters(films)
        data["films"] = {"source": "letterboxd", "placeholder": False, "items": films}
        data["film_matches"] = cache
        missing = [item["title"] for item in films if not item.get("image")]
        if missing:
            notes.append("no poster downloaded for: " + ", ".join(missing))
        unmatched = [item["title"] for item in films if not item.get("filmarks")]
        if unmatched:
            notes.append("no Filmarks match for: " + ", ".join(unmatched))
    elif rss_ok:
        data["films"] = dict(EMPTY_FILMS)
        data["film_matches"] = cache
        notes.append("using empty film fallback")
        clear_film_posters()
    else:
        kept = previous_films(old)
        if kept:
            data["films"] = kept
            notes.append("kept previous Letterboxd films")
        else:
            data["films"] = dict(EMPTY_FILMS)
            notes.append("using empty film fallback")
        if cache:
            data["film_matches"] = cache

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
