"""Replay Nuclear Phynance thread 6082 and Eye51 topic 23. Python 3.12, BS4 4.15.0."""
import argparse
import base64
import csv
import gzip
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent
TITLE = "Heard on the trading floor"
MIRROR = "https://www.eye51.com/np_archive/viewtopic.php?t=23"
KINDS = {"firsthand", "reported", "joke", "reply", "pointer", "unclear"}


def require(condition, context):
    if not condition:
        raise ValueError(context)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def rows(name):
    with (ROOT / name).open(encoding="utf8", newline="") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


def plain(element):
    return " ".join(element.get_text(" ", strip=True).split())


def read_bytes(cache, row, fetch):
    name = row["file"]
    require(re.fullmatch(r"[a-zA-Z0-9_-]+[.](gz|html)", name), name)
    path = cache / name
    archive = name.endswith(".gz")
    if not path.exists() and fetch:
        url = row["url"]
        headers = {"User-Agent": "BlackballArchiveResearch/1.0 (source verification)"}
        if archive:
            require(url.startswith("https://data.commoncrawl.org/crawl-data/CC-MAIN-"), url)
            start = int(row["offset"])
            end = start + int(row["bytes"]) - 1
            headers["Range"] = f"bytes={start}-{end}"
        else:
            require(re.fullmatch(re.escape(MIRROR) + r"(&start=\d+)?", url), url)
        with urlopen(Request(url, headers=headers), timeout=60) as response:
            require(response.url == url, "redirect " + url)
            if archive:
                require(response.status == 206 and response.headers.get("Content-Range") ==
                        row["content_range"], "unexpected range " + url)
            else:
                require(response.status == 200, url)
            data = response.read()
        if archive:
            require(sha(data) == row["sha256"], "changed member " + name)
        with path.open("xb") as stream:
            stream.write(data)
    data = path.read_bytes()
    if archive or not fetch:
        require(sha(data) == row["sha256"] and len(data) == int(row["bytes"]), name)
    elif sha(data) != row["sha256"]:
        print("Different mirror HTML, checking post fields independently", name)
    return data


def unpack(data, row, index):
    key = row["file"]
    offset = int(row["offset"])
    end = offset + len(data) - 1
    require(row["status"] == "206" and re.fullmatch(
        rf"bytes {offset}-{end}/\d+", row["content_range"]), key + " range")
    require(index["filename"] == row["url"].removeprefix("https://data.commoncrawl.org/")
            and index["length"] == row["bytes"] and index["offset"] == row["offset"]
            and index["url"] == row["original"] and index["status"] == "200"
            and index["timestamp"] == re.sub(r"\D", "", row["capture_utc"])
            and index["digest"] == row["payload_sha1_base32"], key + " CDX")
    record = gzip.decompress(data)
    require(sha(record) == row["record_sha256"] and record.endswith(b"\r\n\r\n"), key)
    header, block = record[:-4].split(b"\r\n\r\n", 1)
    parts = header.decode().splitlines()
    require(parts[0].startswith("WARC/"), key)
    fields = dict(line.split(": ", 1) for line in parts[1:])
    require(fields["WARC-Type"] == "response" and fields["WARC-Date"] == row["capture_utc"]
            and fields["WARC-Target-URI"] == row["original"]
            and fields["WARC-Record-ID"] == row["record_id"]
            and int(fields["Content-Length"]) == len(block), key + " WARC")
    http, payload = block.split(b"\r\n\r\n", 1)
    digest = base64.b32encode(hashlib.sha1(payload).digest()).decode()
    require(re.match(rb"HTTP/\S+ 200\b", http) and sha(payload) == row["payload_sha256"]
            and fields["WARC-Payload-Digest"] == "sha1:" + digest
            and digest == index["digest"], key + " payload")
    return BeautifulSoup(payload, "html.parser")


def original(doc):
    link = doc.select_one('a[id$="LinkPost"]')
    require(link and plain(link) == TITLE and link["href"].endswith("PostIDKey=6082")
            and plain(doc.select_one('a[id$="LinkForum"]')) == "Off-Topic", "wrong thread")
    table = doc.select_one("#PostView1__ctl0_PostList")
    posts = table.select('tr[class^="PostRow"]')
    require(0 < len(posts) == len(table.select('tr[class^="PostActionsRow"]'))
            == len(table.select('tr[class^="PostBodyRow"]')), "unpaired records")
    for post in posts:
        action = post.find_next_sibling("tr")
        require(action["class"][0].startswith("PostActionsRow"), "missing actions")
        href = action.select_one('a[href*="Create%20Post.aspx"]')["href"]
        key = re.search(r"PostIDKey=(\d+)", href)[1]
        author = plain(post.select_one("td.AuthorCell a"))
        stamp = plain(post.select_one('tr[class^="PostHeaderRow"] span:nth-of-type(2)'))
        body = plain(post.select_one('tr[class^="PostBodyRow"]'))
        yield key, (author, stamp, body)


def mirror(doc, url):
    require(plain(doc.select_one(".topic-title")) == TITLE and
            plain(doc.select_one('[data-forum-id="11"] a')) == "Off-Topic", url)
    for item in doc.select(".post"):
        author = item.select_one(".author")
        yield "np_" + item["id"], (plain(author.strong), author.time["datetime"][:10],
                                   plain(item.select_one(".content")), url + "#" + item["id"])


def collect(cache, fetch=False):
    warcs = rows("warcs.tsv")
    indexes = []
    for line in (ROOT / "captures.cdx").read_text().splitlines():
        if line.startswith("{"):
            indexes.append(json.loads(line))
        else:
            surt, timestamp, body = line.split(" ", 2)
            indexes.append(dict(json.loads(body), urlkey=surt, timestamp=timestamp))
    records, locations, eyes = {}, defaultdict(list), {}
    listing_count = 0
    require(len({r["capture"] for r in warcs}) == len(warcs) == len({r["file"] for r in warcs}),
            "duplicate capture or cache filename")
    for row, index in zip(warcs, indexes, strict=True):
        doc = unpack(read_bytes(cache, row, fetch), row, index)
        if row["role"] == "listing":
            link = doc.select_one('a[href$="PostIDKey=6082"]')
            require(plain(link) == TITLE and "630 105,027 FDAXHunter" in
                    plain(link.find_parent("tr")) and row["original"].endswith("ForumIDKey=10"),
                    "listing changed")
            listing_count += 1
            continue
        found = list(original(doc))
        require(len(set(k for k, _ in found)) == len(found) == int(row["posts"]),
                row["file"] + " post count")
        for key, entry in found:
            if key in records:
                require(records[key] == entry, "variant in original ID " + key)
            records[key] = entry
            locations[key].append(row["capture"])
    require(listing_count == 1, "expected one forum listing")
    for row in rows("mirror.tsv"):
        doc = BeautifulSoup(read_bytes(cache, row, fetch), "html.parser")
        for ident, entry in mirror(doc, row["url"]):
            require(ident not in eyes, ident)
            eyes[ident] = entry
    return records, locations, eyes


def verify(cache, fetch=False):
    records, locations, eyes = collect(cache, fetch)
    seen_mirror, seen_original = set(), set()
    counts = Counter()
    for row in rows("posts.tsv"):
        key, ident = row["post_id_key"], row["eye51_id"]
        require(row["form"] in KINDS and row["reading"].strip(), row)
        if key != "-":
            who, stamp, text = records[key]
            require(key not in seen_original and who == row["handle"]
                    and stamp == row["display_time"] and sha(text.encode()) == row["cc_sha256"]
                    and ",".join(locations[key]) == row["captures"], key)
            seen_original.add(key)
        if ident != "-":
            author, day, body, link = eyes[ident]
            require(ident not in seen_mirror and author == row["handle"]
                    and day == row["display_time"][:10] and link == row["eye51_url"]
                    and sha(body.encode()) == row["eye51_sha256"], ident)
            seen_mirror.add(ident)
        if key == "-":
            require(ident != "-" and row["cc_sha256"] == row["captures"] == "-", row)
            expected = "mirror_only"
        elif ident == "-":
            require(row["eye51_url"] == row["eye51_sha256"] == "-", row)
            expected = "cc_only"
        else:
            expected = "same_text" if text == body else "variant"
        require(row["match"] == expected, row)
        counts[expected] += 1
    require(seen_original == set(records) and seen_mirror == set(eyes), "missing records")
    print(f"{len(records)} original IDs, {len(eyes)} mirror IDs, {sum(counts.values())} combined",
          dict(counts))
    return records, eyes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true", help="Fetch missing objects only")
    args = parser.parse_args()
    if args.fetch:
        args.cache.mkdir(exist_ok=True, parents=True)
    verify(args.cache, args.fetch)
