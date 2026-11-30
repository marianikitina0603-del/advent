#!/usr/bin/env python3
"""Verify the entire encrypted release without publishing tasks or printing answer keys."""

from contextlib import redirect_stdout
from datetime import date, datetime
from io import StringIO
import json
import os
import subprocess
from zoneinfo import ZoneInfo

from release_chronburg import ROOT, decode_bank, publish, release_dates, validate_day


def main():
    bank = decode_bank(os.environ["CHRONBURG_RELEASE_KEY"])
    dates = list(release_dates(bank))
    if [day for day, _, _ in dates] != list(range(2, 25)):
        raise ValueError("Expected the complete December release calendar")

    today = datetime.now(ZoneInfo("Europe/Moscow")).date()
    checks = [date(2026, 11, 30), date(2026, 12, 1)]
    checks.extend(release_date for _, release_date, _ in dates)
    payloads = []
    published = set()
    for day, release_date, payload in dates:
        validate_day(payload, day)
        if day >= 10:
            payloads.append(payload)
        if (ROOT / "data" / f"day{day:02d}.json").is_file():
            if today < release_date:
                raise ValueError(f"Day {day:02d}: future release file found")
            published.add(day)

    for cutoff in checks:
        with redirect_stdout(StringIO()) as capture:
            changed = publish(cutoff, dry_run=True)
        due = {day for day, release_date, _ in dates if release_date <= cutoff}
        expected = due - published
        if changed != len(expected):
            raise ValueError(f"Incorrect release count at {cutoff}")
        statuses = set(capture.getvalue().splitlines())
        for day, release_date, _ in dates:
            suffix = ("already published" if day in published else "eligible (dry run)") if day in due \
                else f"locked until {release_date.isoformat()} Europe/Moscow"
            if f"Day {day:02d}: {suffix}" not in statuses:
                raise ValueError(f"Incorrect release status for day {day:02d} at {cutoff}")

    subprocess.run(["node", "-e", """
        const fs = require("node:fs");
        const {valid} = require("./js/chronburg-answer-sets.js");
        const payloads = JSON.parse(fs.readFileSync(0, "utf8"));
        let checked = 0;
        for (const {day, exams} of payloads) {
          for (const [exam, items] of Object.entries(exams)) {
            for (const [index, item] of items.entries()) {
              if (![item, item.reserve].every(valid)) {
                throw new Error("Invalid answer key for " + day + "/" + exam + "/" + (index + 1));
              }
              checked += 2;
            }
          }
        }
        if (checked !== 220) throw new Error("Expected 220 new tasks");
        console.log("PASS: " + checked + " answer keys accepted");
    """], cwd=ROOT, input=json.dumps(payloads), text=True, check=True)
    print(f"PASS: {len(checks)} calendar cutoffs, full bank, no future release files")


if __name__ == "__main__":
    main()
