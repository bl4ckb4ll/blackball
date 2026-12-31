"""A catalogue lead alone cannot establish a reading or graded problem."""
import csv
from pathlib import Path


def read(name):
    with Path(__file__).with_name(name + ".tsv").open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


def counts(leads, readings, tasks):
    catalogue = {item["lead"]: item for item in leads}
    assigned = {}
    for row in readings:
        if not all(row.get(key, "").strip() for key in (
                "assignment", "institution", "term", "course", "section", "instructor",
                "edition", "sections", "instruction", "dated_syllabus")):
            raise ValueError("missing section-specific reading evidence")
        if row["assignment"] in assigned or row["edition"] != catalogue[row["lead"]]["edition"]:
            raise ValueError("check assignment identity and edition")
        assigned[row["assignment"]] = row
    for row in tasks:
        if row["assignment"] not in assigned or not all(row.get(key, "").strip() for key in (
                "task", "problem", "reading_required", "grading_evidence")):
            raise ValueError("graded problem lacks evidence or assigned reading")
    return len(catalogue), len(assigned), len(tasks)


if __name__ == "__main__":
    data = [read(name) for name in ("leads", "readings", "tasks")]
    assert counts(*data) == (1, 0, 0)
    suggested = dict(data[0][0], course="Bonds", source="fixture bookstore")
    assert counts([suggested], [], []) == (1, 0, 0)
    sample = dict(assignment="A", lead=suggested["lead"], institution="Fixture",
                  term="Fall", course="Bonds", section="01", instructor="Teacher",
                  edition=suggested["edition"], sections="Chapter 1",
                  instruction="Read chapter 1", dated_syllabus="fixture dated syllabus")
    task = dict(task="one", assignment="A", problem="Q1", reading_required="Use chapter 1",
                grading_evidence="fixture marked solution")
    assert counts([suggested], [sample], [task]) == (1, 1, 1)
    for readings, tasks in [([dict(sample, section="")], []), ([], [task]),
                            ([dict(sample, edition="other edition")], [])]:
        try:
            counts([suggested], readings, tasks)
        except ValueError:
            continue
        raise AssertionError("unsupported evidence accepted")
    print("Catalogue leads, confirmed readings, graded tasks", counts(*data))
