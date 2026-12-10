"""Consistent SQLite snapshots; restoration only to a new destination."""

import argparse
import sqlite3
from pathlib import Path

from settings import PRIVATE


def snapshot(source: Path, destination: Path):
    source, destination = source.resolve(), destination.resolve()
    if not source.is_file():
        raise ValueError("Source database does not exist.")
    if destination.exists():
        raise ValueError("Destination already exists. Choose a new private path.")
    destination.parent.mkdir(parents=True, exist_ok=True)
    # Exclusive creation prevents accidental overwrite even if another process races.
    with destination.open("xb"):
        pass
    try:
        with sqlite3.connect(source.as_uri() + "?mode=ro", uri=True) as original:
            with sqlite3.connect(destination) as copy:
                original.backup(copy)
                if copy.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                    raise ValueError("Snapshot integrity check failed.")
    except BaseException:
        destination.unlink(missing_ok=True)  # Only the new file this function exclusively created.
        raise
    return destination


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=["backup", "restore"])
    parser.add_argument("path", type=Path)
    parser.add_argument("destination", type=Path, nargs="?")
    args = parser.parse_args()
    if args.operation == "backup":
        target = snapshot(PRIVATE / "voice.sqlite", args.path)
    else:
        if args.destination is None:
            parser.error("Restore requires a NEW destination path.")
        target = snapshot(args.path, args.destination)
    print("Verified SQLite snapshot:", target)
