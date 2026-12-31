"""Count advertised identifiers and separately documented starts within a snapshot."""
import csv
from datetime import date
from pathlib import Path


def read(name):
    with Path(__file__).with_name(name + ".tsv").open(encoding="utf-8", newline="") as source:
        return list(csv.DictReader(source, delimiter="\t"))


def count(postings, locations, starts):
    index = {row["observation"]: row for row in postings}
    if len(index) != len(postings) or any(loc["observation"] not in index for loc in locations):
        raise ValueError("ambiguous observation or orphan location")
    keys, assignments = set(), {}
    for row in postings:
        if row["task_class"] != "mathematical":
            continue
        key = (row["employer"], row["requisition"], row["opening_episode"])
        if not all(key):
            raise ValueError("incomplete requisition identity")
        signature = (date.fromisoformat(row["observed"]), row["team"], row["disclosed_seats"])
        if assignments.setdefault(key, signature) != signature:
            raise ValueError("review possible reopening, team change or revised headcount")
        keys.add(key)
    hires = {}
    for start in starts:
        advert = index[start["observation"]]
        if advert["task_class"] != "mathematical":
            continue
        if not start["evidence"].strip() or not start["start_id"]:
            raise ValueError("each start needs independent evidence")
        year = date.fromisoformat(start["start_date"]).year
        hires.setdefault(year, set()).add((advert["employer"], start["start_id"]))
    return len(keys), {year: len(ids) for year, ids in hires.items()} or None


if __name__ == "__main__":
    posts, places, starts = map(read, ("postings", "locations", "starts"))
    measured = count(posts, places, starts)
    assert measured == (2, None)
    role = posts[0]
    unrelated = dict(role, observation="unrelated", requisition="other", task_class="unrelated")
    cities = [dict(observation=role["observation"], city=city) for city in ("A", "B", "C")]
    assert count([role, unrelated], cities, []) == (1, None)
    start = dict(observation=role["observation"], start_id="fixture", start_date="2027-01-15", evidence="synthetic")
    assert count([role], cities, [start, start]) == (1, {2027: 1})
    print("Observed identifiers and independently confirmed starts by year", measured)
