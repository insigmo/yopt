#!/usr/bin/env python3
"""Collect the project's source code into one text file.

Each file is preceded by a header line with its path:

    # src/main.js
    ...file contents...

Files are taken from `git ls-files` (tracked files only, so .gitignore is
respected). Binary files, lockfiles and generated build output are skipped.

Usage:
    python scripts/collect_sources.py [-o OUTPUT] [--include-generated]
"""

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Generated or noisy files left out unless --include-generated is given.
GENERATED = {
    "package-lock.json",
    "dist/yopt.js",
}

BINARY_EXT = {
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".webp", ".bmp",
    ".pdf", ".zip", ".gz", ".tar", ".7z", ".woff", ".woff2", ".ttf", ".otf",
    ".mp3", ".mp4", ".webm", ".exe", ".dll", ".so", ".bin",
}


def tracked_files():
    out = subprocess.run(
        ["git", "ls-files", "-z"],
        cwd=ROOT, check=True, capture_output=True,
    ).stdout.decode("utf-8")
    return sorted(p for p in out.split("\0") if p)


def read_text(path: Path):
    data = path.read_bytes()
    if b"\0" in data:
        return None
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return None


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("-o", "--output", default="sources.txt",
                    help="output file (default: sources.txt in the project root)")
    ap.add_argument("--include-generated", action="store_true",
                    help="also include lockfiles and build output")
    args = ap.parse_args()

    out_path = Path(args.output)
    if not out_path.is_absolute():
        out_path = ROOT / out_path
    out_rel = out_path.resolve().relative_to(ROOT).as_posix() \
        if out_path.resolve().is_relative_to(ROOT) else None

    parts, skipped = [], []
    for rel in tracked_files():
        if rel == out_rel:
            continue
        if not args.include_generated and rel in GENERATED:
            skipped.append(rel)
            continue
        if Path(rel).suffix.lower() in BINARY_EXT:
            skipped.append(rel)
            continue
        path = ROOT / rel
        if not path.is_file():
            continue
        text = read_text(path)
        if text is None:
            skipped.append(rel)
            continue
        parts.append(f"# {rel}\n{text.rstrip()}\n")

    out_path.write_text("\n".join(parts), encoding="utf-8", newline="\n")
    print(f"{len(parts)} files -> {out_path}")
    if skipped:
        print("skipped: " + ", ".join(skipped), file=sys.stderr)


if __name__ == "__main__":
    main()
