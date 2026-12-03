#!/usr/bin/env python3
"""Compare committed Chronburg releases with their public GitHub Pages files."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PAGES = "https://marianikitina0603-del.github.io/advent/"


def stale_release(release):
    path, expected = release
    request = Request(
        f"{PAGES}{path}?release-check={time.time_ns()}",
        headers={"Cache-Control": "no-cache", "User-Agent": "Chronburg release verification"},
    )
    try:
        with urlopen(request, timeout=8) as response:
            if response.read(len(expected) + 1) == expected:
                return None
    except (URLError, TimeoutError):
        pass
    return path


def stale_releases():
    releases = []
    for day in range(2, 25):
        path = f"data/day{day:02d}.json"
        file = ROOT / path
        if file.is_file():
            releases.append((path, file.read_bytes()))

    with ThreadPoolExecutor(max_workers=8) as pool:
        return [path for path in pool.map(stale_release, releases) if path]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wait", action="store_true", help="Wait for Pages to serve the new deployment")
    args = parser.parse_args()
    if args.wait:
        for attempt in range(8):
            stale = stale_releases()
            if not stale:
                print("Verified published task files on GitHub Pages")
                return
            print("Waiting for Pages:", ", ".join(stale), flush=True)
            if attempt < 7:
                time.sleep(8)
        raise SystemExit("Pages did not serve the expected release files")

    changed = os.environ.get("RELEASE_CHANGED") == "true"
    stale = stale_releases() if not changed else []
    needs_deploy = changed or bool(stale)
    if stale:
        print("Pages needs deployment for:", ", ".join(stale))
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        output.write(f"needs_deploy={str(needs_deploy).lower()}\n")


if __name__ == "__main__":
    main()
