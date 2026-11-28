"""Validate the collector's on-disk cursor and publish its factual TSVs."""
from argparse import ArgumentParser
import csv
from datetime import UTC, datetime
import hashlib
import json
from pathlib import Path
import re
import runpy
import shlex
import sys
import tempfile
from urllib.parse import urlsplit

FIELDS = "cell_id trade query geography channel window url page_limit cursor_policy".split()
POLICIES = {"indeed", "first_page", "indeed_ad", "source_probe"}
PAGE_FIELDS = (
    "state row_count ordered_keys_sha256 next_url reported_total raw_sha256 entity_sha256 note".split()
)
CAPTURE_FIELDS = (
    "cell_id page_number disposition url started_utc finished_utc fetch_exit tee_exit "
    "http_status effective_url redirect_chain raw_bytes stderr_sha256 projection_sha256 command "
).split() + PAGE_FIELDS


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def utc_now():
    return datetime.now(UTC).isoformat(timespec="microseconds")


def need(condition, message):
    if not condition:
        raise ValueError(message)


def rows(path):
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle, delimiter="\t")
        values = list(reader)
        fields = reader.fieldnames
    need(fields and len(fields) == len(set(fields)), f"invalid header in {path.name}")
    need(all(None not in row and None not in row.values() for row in values), f"misaligned TSV {path.name}")
    return fields, values


def write_table(path, fields, data):
    pending = path.with_name("." + path.name + ".new")
    with pending.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fields, delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(data)
    pending.replace(path)


def write_text(path, value):
    pending = path.with_name("." + path.name + ".new")
    pending.write_text(value, encoding="utf-8")
    pending.replace(path)


def public_url(value):
    try:
        parts = urlsplit(value)
        return (
            parts.scheme == "https" and bool(parts.hostname) and parts.port is None
            and parts.username is None and not parts.fragment
            and not re.search(r"\s|[\x00-\x1f\x7f\\]", value)
        )
    except ValueError:
        return False


def manifest_rows(path):
    fields, data = rows(path)
    need(fields == FIELDS and data, "expected the canonical nine-column, nonempty search matrix")
    seen = set()
    for row in data:
        cell = row["cell_id"]
        need(re.fullmatch(r"[a-z0-9][a-z0-9-]{0,95}", cell) and cell not in seen, f"invalid or repeated cell ID: {cell}")
        need(all(value and not re.search(r"[\x00-\x1f\x7f]", value) for value in row.values()), f"missing or unsafe field in {cell}")
        policy = row["cursor_policy"]
        need(policy in POLICIES, f"unsupported cursor policy in {cell}")
        cap = row["page_limit"]
        need(cap.isascii() and cap.isdigit() and 1 <= int(cap) <= 100, f"invalid page cap in {cell}")
        need(policy == "indeed" or int(cap) == 1, f"policy {policy} requires a one-attempt cap")
        need(public_url(row["url"]), f"expected a public https URL in {cell}")
        parsed = urlsplit(row["url"])
        if policy != "source_probe":
            need(parsed.hostname in {"www.indeed.com", "indeed.com"}, f"unexpected provider in {cell}")
            if policy == "indeed_ad":
                need(parsed.path == "/viewjob", f"expected an Indeed detail path in {cell}")
            else:
                need(parsed.path == "/jobs" or re.fullmatch(r"/q-[^/]+-jobs\.html", parsed.path),
                     f"expected an Indeed search path in {cell}")
        seen.add(cell)
    return data


def initialize(mode, manifest, run, tools):
    manifest_rows(manifest)
    python, icu, native, grease = tools
    required = {
        "python": python, "icu": icu, "grease": grease,
        "icu_transport": native / "libicu_transport.so",
        "collector": Path(__file__).with_name("collect.grease"),
        "state": Path(__file__).resolve(),
        "projection": Path(__file__).with_name("project-page.py"),
        "replay": Path(__file__).with_name("pilot-2026-11-28") / "replay.grease",
        "pilot_parser": Path(__file__).with_name("pilot-2026-11-28") / "project-cards.py",
    }
    companions = {
        "icu_chez_payload": icu.parent / "icu_app" / "icu.so",
        "grease_native_payload": grease.with_name("ysh"),
    }
    required.update((name, path) for name, path in companions.items() if path.is_file())
    inputs = [{"component": name, "path": str(path), "sha256": digest(path)} for name, path in required.items()]
    manifest_bytes = manifest.read_bytes()
    manifest_hash = hashlib.sha256(manifest_bytes).hexdigest()
    inputs.append({"component": "manifest", "path": "manifest.tsv", "sha256": manifest_hash})
    if mode == "run":
        need(not run.exists() and not run.is_symlink(), "run directory already exists; use resume")
        with tempfile.TemporaryDirectory(prefix=".collect-", dir=run.parent) as private:
            draft = Path(private) / "run"
            draft.mkdir(mode=0o700)
            (draft / "cells").mkdir()
            (draft / "interrupted").mkdir()
            (draft / "manifest.tsv").write_bytes(manifest_bytes)
            manifest_rows(draft / "manifest.tsv")
            write_table(draft / "inputs.tsv", ["component", "path", "sha256"], inputs)
            draft.rename(run)
        return
    _, frozen = rows(run / "inputs.tsv")
    need(frozen == inputs and digest(run / "manifest.tsv") == manifest_hash,
         "run inputs differ from the frozen manifest or executable fingerprints; start a new run")


def metadata(folder):
    return json.loads((folder / "request.json").read_text(encoding="utf-8"))


def page(folder):
    fields, data = rows(folder / "projection/page.tsv")
    need(fields == PAGE_FIELDS and len(data) == 1, f"invalid projection summary at {folder.name}")
    return data[0]


def work_cell(run, cell):
    return run / "cells" / cell["cell_id"]


def folders_for(run, cell):
    dest = work_cell(run, cell)
    if not dest.exists():
        return []
    folders = sorted(p for p in dest.iterdir() if p.is_dir() and re.fullmatch(r"[0-9]{6}", p.name))
    need([p.name for p in folders] == [f"{i:06d}" for i in range(1, len(folders) + 1)],
         f"noncontiguous cursor for {cell['cell_id']}")
    return folders


def progress(run, cell):
    """Keep page evidence even when its board keys repeat an earlier ordered list."""
    prior = []
    seen_urls = set()
    seen_digests = set()
    target = cell["url"]
    terminal = "pending"
    for folder in folders_for(run, cell):
        request = metadata(folder)
        need(not prior or terminal == "pending", f"capture after terminal cursor for {cell['cell_id']}")
        need(request["url"] == target and request["cell_id"] == cell["cell_id"],
             f"committed request does not match cursor for {cell['cell_id']}")
        need(request["number"] == folder.name, "committed request number mismatch")
        observed = page(folder)
        state = observed["state"]
        order_digest = observed["ordered_keys_sha256"]
        overlap = (
            state in {"index_page", "pagination_unresolved"} and order_digest in seen_digests
        )
        if order_digest:
            seen_digests.add(order_digest)
        seen_urls.add(target)
        target = observed["next_url"]
        if target:
            need(public_url(target), "projected next URL is invalid")
        disposition = "repeated_page" if overlap else "retained"
        prior.append((folder, request, observed, disposition))
        if overlap:
            terminal = "repeated_page"
        elif not target:
            terminal = state
        elif target in seen_urls:
            terminal = "repeated_cursor"
        elif len(prior) >= int(cell["page_limit"]):
            terminal = "capped"
    return prior, target, terminal


def prepare(run, cell):
    dest = work_cell(run, cell)
    dest.mkdir(exist_ok=True)
    prior, target, terminal = progress(run, cell)
    if terminal != "pending":
        return
    pending = dest / ".pending"
    pending.mkdir()
    request = {
        "cell_id": cell["cell_id"], "number": f"{len(prior) + 1:06d}",
        "url": target, "prepared_utc": utc_now(),
    }
    write_text(pending / "request.json", json.dumps(request, sort_keys=True) + "\n")
    write_table(pending / "request.tsv", ["source_id", "url"],
                [{"source_id": cell["cell_id"], "url": target}])
    print(target)


ATTEMPT_FILES = (
    "request.json", "request.tsv", "transfer/inputs.sha256",
    "capture/argv.txt", "capture/started.utc", "capture/finished.utc", "capture/fetch.exit",
    "capture/tee.exit", "capture/stdout.bin", "capture/stdout.sha256", "capture/stderr",
    "projection/page.tsv", "projection/cards.tsv", "projection/detail.tsv",
)


def attempt_hashes(folder):
    return "".join(f"{digest(folder / name)}  {name}\n" for name in ATTEMPT_FILES)


def recover(run):
    for cell in manifest_rows(run / "manifest.tsv"):
        for folder in folders_for(run, cell):
            need((folder / "attempt.sha256").read_text() == attempt_hashes(folder),
                 f'committed capture changed for {cell["cell_id"]}/{folder.name}')
        pending = work_cell(run, cell) / ".pending"
        if pending.exists():
            interrupted = run / "interrupted"
            attempt = f'{cell["cell_id"]}-{len(list(interrupted.iterdir())) + 1:06d}'
            pending.rename(interrupted / attempt)
    (run / "report.sha256").unlink(missing_ok=True)


def commit(run, cell):
    pending = work_cell(run, cell) / ".pending"
    request = metadata(pending)
    prior, target, terminal = progress(run, cell)
    need(terminal == "pending" and request["cell_id"] == cell["cell_id"]
         and request["number"] == f"{len(prior) + 1:06d}" and request["url"] == target,
         "pending request does not match the frozen cursor")
    observed = page(pending)
    capture = pending / "capture"
    need((capture / "argv.txt").read_text().splitlines()[-1] == target, "captured URL does not match cursor")
    payload = capture / "stdout.bin"
    need((capture / "stdout.sha256").read_text().split()[0] == digest(payload),
         "captured body and hash disagree")
    need(not observed["raw_sha256"] or observed["raw_sha256"] == digest(payload),
         "captured body and projection disagree")
    write_text(pending / "attempt.sha256", attempt_hashes(pending))
    pending.rename(pending.with_name(request["number"]))


def captured_row(run, folder, request, observation, disposition, native, projection_sha):
    capture = folder / "capture"
    argv = (capture / "argv.txt").read_text().splitlines()
    output = capture.relative_to(run)
    fetch_command = "env LD_LIBRARY_PATH=" + shlex.quote(native) + " timeout 45 " + shlex.join(argv)
    # Replay wrote these under transfer/<cell> before Grease moved the completed files.
    destination = output.parent.parent / ".pending/transfer" / request["cell_id"]
    command = (
        f"{fetch_command} 2>{shlex.quote(str(destination / 'stderr'))}"
        f" | tee {shlex.quote(str(destination / 'stdout.bin'))} >/dev/null"
    )

    def read(name):
        return (capture / name).read_text().strip()
    return {
        "cell_id": request["cell_id"], "page_number": request["number"], "disposition": disposition,
        "url": request["url"], "started_utc": read("started.utc"), "finished_utc": read("finished.utc"),
        "fetch_exit": read("fetch.exit"), "tee_exit": read("tee.exit"), "http_status": "unknown",
        "effective_url": "", "redirect_chain": "", "raw_bytes": (capture / "stdout.bin").stat().st_size,
        "stderr_sha256": digest(capture / "stderr"), "projection_sha256": projection_sha,
        "command": command, **observation,
    }


VERSION_FIELDS = "board_job_key observation_kind version_sha256 cell_id page_number".split()
OBSERVATION_COORDINATES = {
    "cell_id", "page_number", "index_source", "rank_in_payload", "detail_url",
    "source_id", "source_url", "identity_source", "sponsored",
}


def version_hash(row):
    # Source coordinates live on the observation. The version describes its projected facts.
    stable = {name: value for name, value in row.items() if name not in OBSERVATION_COORDINATES}
    canonical = json.dumps(stable, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode()).hexdigest()


def versions(postings, details, repeated):
    for kind, facts in (
        ("index_card", postings), ("posting_detail", details), ("repeated_index_card", repeated)
    ):
        for row in facts:
            yield {
                "board_job_key": row["board_job_key"], "observation_kind": kind,
                "version_sha256": version_hash(row),
                "cell_id": row["cell_id"], "page_number": row["page_number"],
            }


def report(run):
    cells, captures, postings, details, repeated = [], [], [], [], []
    # Initialize headers even when e.g. every source was blocked.
    here = Path(__file__).parent
    base_card_fields = list(runpy.run_path(str(here / "pilot-2026-11-28/project-cards.py"))["FIELDS"])
    base_detail_fields = list(runpy.run_path(str(here / "project-page.py"))["DETAIL_FIELDS"])
    _, inputs = rows(run / "inputs.tsv")
    tool_rows = {row["component"]: row for row in inputs}
    native = str(Path(tool_rows["icu_transport"]["path"]).parent)
    projection_sha = tool_rows["projection"]["sha256"]
    for cell in manifest_rows(run / "manifest.tsv"):
        prior, target, terminal = progress(run, cell)
        need(terminal != "pending", f"unprocessed cell {cell['cell_id']}; resume the run")
        count = 0
        seen_card_versions = set()
        for folder, request, observation, disposition in prior:
            captures.append(captured_row(run, folder, request, observation, disposition, native, projection_sha))
            card_fields, cards = rows(folder / "projection/cards.tsv")
            detail_fields, ads = rows(folder / "projection/detail.tsv")
            need(card_fields == base_card_fields and detail_fields == base_detail_fields, "projection schema changed")
            prefix = {"cell_id": cell["cell_id"], "page_number": request["number"]}
            card_observations = [{**prefix, **row} for row in cards]
            if disposition == "retained":
                postings.extend(card_observations)
                details.extend({**prefix, **row} for row in ads)
                count += len(cards) + len(ads)
                seen_card_versions.update(version_hash(row) for row in card_observations)
            else:
                repeated.extend(row for row in card_observations
                                if version_hash(row) not in seen_card_versions)
        cells.append({**cell, "attempts": len(prior), "yield": count, "terminal_state": terminal,
                      "last_url": prior[-1][1]["url"], "next_url": target})
    tables = [
        ("cells.tsv", FIELDS + ["attempts", "yield", "terminal_state", "last_url", "next_url"], cells),
        ("captures.tsv", CAPTURE_FIELDS, captures),
        ("postings.tsv", ["cell_id", "page_number"] + base_card_fields, postings),
        ("detailed-postings.tsv", ["cell_id", "page_number"] + base_detail_fields, details),
        ("posting-versions.tsv", VERSION_FIELDS, versions(postings, details, repeated)),
        ("repeated-observations.tsv", ["cell_id", "page_number"] + base_card_fields, repeated),
    ]
    for name, header, data in tables:
        write_table(run / name, header, data)
    write_text(run / "report.sha256", "".join(f"{digest(run / name)}  {name}\n" for name, _, _ in tables))


def main():
    parser = ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    init = commands.add_parser("init")
    init.add_argument("mode", choices=["run", "resume"])
    init.add_argument("manifest", type=Path)
    init.add_argument("run", type=Path)
    init.add_argument("tools", type=Path, nargs=4)
    for command in ("recover", "prepare", "commit", "report"):
        selected = commands.add_parser(command)
        selected.add_argument("run", type=Path)
        if command in {"prepare", "commit"}:
            selected.add_argument("cell_id")
    args = parser.parse_args()
    if args.command == "init":
        initialize(args.mode, args.manifest, args.run, args.tools)
    elif args.command == "recover":
        recover(args.run)
    elif args.command == "report":
        report(args.run)
    else:
        data = manifest_rows(args.run / "manifest.tsv")
        cell = next((row for row in data if row["cell_id"] == args.cell_id), None)
        need(cell is not None, f"unknown matrix cell {args.cell_id}")
        (prepare if args.command == "prepare" else commit)(args.run, cell)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        print(f"collector: {error}", file=sys.stderr)
        sys.exit(2)
