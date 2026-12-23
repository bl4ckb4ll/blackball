"""Run against a replayed private cache. Does not modify it."""
import json
import sys
from pathlib import Path

from bs4 import BeautifulSoup

from replay import ROOT, original, read_bytes, rows, unpack, verify


def reject(call, *args):
    try:
        call(*args)
    except ValueError:
        return
    raise RuntimeError("accepted an invalid input")


def test(cache):
    orig, eyes = verify(cache)
    if len(orig) != 106 or len(eyes) != 212:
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
    print("Rejected six bad inputs including a wrong thread and a missing post ID row.")


if __name__ == "__main__":
    test(Path(sys.argv[1]))
