"""Run against a replayed private cache. Does not modify it."""
import json
import sys
from pathlib import Path

from bs4 import BeautifulSoup

from replay import check_wayback, check_pairs, ROOT, original, read_bytes, rows, unpack, verify


def reject(call, *args):
    try:
        call(*args)
    except ValueError:
        return
    raise RuntimeError("accepted an invalid input")


def test(cache):
    orig, eyes = verify(cache)
    if len(orig) != 218 or len(eyes) != 212:
        raise RuntimeError("wrong index size")
    if "staffing" not in orig["35635"][2] or "staffing" in eyes["np_p1055"][2]:
        raise RuntimeError("lost the difference between the sources")
    if orig["199942"][0] != "pj" or orig["199942"][1][:10] != "2020-12-07":
        raise RuntimeError("lost a later reply")
    for row, line in zip(rows("warcs.tsv"), (ROOT / "captures.cdx").read_text().splitlines(),
                         strict=True):
        if "2018-51" in row["file"] and row["original"].endswith("PageIndex=2"):
            break
    else:
        raise RuntimeError("control page missing")
    index = json.loads(line)
    data = read_bytes(cache, row, False)
    doc = unpack(data, row, index)
    if len(list(original(doc))) != 25:
        raise RuntimeError("bad control")
    reject(unpack, data, dict(row, status="200"), index)
    reject(unpack, data, dict(row, offset=str(int(row["offset"]) + 1)), index)
    reject(unpack, data, row, dict(index, digest="A" * 32))
    reject(unpack, data, dict(row, payload_sha256="0" * 64), index)
    wrong = BeautifulSoup(str(doc).replace("Heard on the trading floor", "Other"), "html.parser")
    reject(list, original(wrong))
    doc.select_one('tr[class^="PostActionsRow"]').decompose()
    reject(list, original(doc))

    ia = json.loads((ROOT / 'wayback.cdx').read_bytes())
    r = next(x for x in rows("wayback.tsv") if x["capture"] == "IA019")
    entry = ia[int(r["cdx_row"])]
    html = (cache / r["file"]).read_bytes()
    check_wayback(r, entry, html, "text/html")
    reject(check_wayback, r, ia[20], html, "text/html")
    reject(check_wayback, r, entry, html + b" ", "text/html")
    reject(check_wayback, dict(r, effective_url=r["url"].replace("17", "18")),
           entry, html, "text/html")
    if "<unintelligible>" not in orig["152939"][2] or "unintelligible" in eyes["np_p1165"][2]:
        raise RuntimeError("lost the missing stage direction")
    image = rows("attachments.tsv")[0]
    reject(check_wayback, image, json.loads((ROOT / "bonus.cdx").read_bytes())[1],
           b"not a JPEG", "image/jpeg")

    # Two same-day AndyM entries cannot be paired by author and day alone.
    posts = rows("posts.tsv")
    a, b = [r for r in posts if r["post_id_key"] in {"121509", "121510"}]
    cc = {r["post_id_key"]: orig[r["post_id_key"]] for r in posts if r["captures"] != "-"}
    locations = {r["post_id_key"]: r["captures"].split(",") for r in posts}
    sources = {r["post_id_key"]: r["wayback_captures"].split(",") for r in posts}
    args = cc, locations, eyes, orig, sources
    reject(check_pairs, *args, posts[:-1])
    reject(check_pairs, *args, [*posts, posts[0]])
    reject(check_pairs, {**cc, "6082": orig["6101"]}, *args[1:], posts)
    for field in ("eye51_id", "eye51_url", "eye51_sha256"):
        a[field], b[field] = b[field], a[field]
    reject(check_pairs, *args, posts)
    print("Rejected 14 damaged inputs, including a same-day swap and a neighboring capture.")


if __name__ == "__main__":
    test(Path(sys.argv[1]))
