"""Check the day, track and task index of every figure without logging task content."""
import os

from release_chronburg import ROOT, decode_bank, expected_counts, release_dates, validate_day

PICTURES = ROOT / "assets" / "pic"
FORMATS = {".png", ".webp", ".svg", ".jpg", ".jpeg"}


def expected_figures(day, exam, index, reserve):
    prefix = f"{exam}_r_" if reserve else f"{exam}_"
    folder = PICTURES / (f"{exam}_reserve" if reserve else f"{exam}_osn")
    stems = {f"{prefix}{day:02d}_{index:02d}"} if exam == "oge" else {
        f"{prefix}{day}_{index}", f"{prefix}{day:02d}_{index}"
    }
    return {
        path.relative_to(ROOT).as_posix()
        for stem in stems
        for path in folder.glob(stem + ".*")
        if path.is_file() and path.suffix.lower() in FORMATS
    }


def main():
    bank = decode_bank(os.environ.get("CHRONBURG_RELEASE_KEY", ""))
    dates = list(release_dates(bank))
    if [day for day, _, _ in dates] != list(range(2, 25)):
        raise ValueError("Figure audit requires a complete bank for days 2–24")

    issues = []
    figures = set()
    for day, _, payload in dates:
        validate_day(payload, day)
        for exam in expected_counts(day):
            for index, item in enumerate(payload["exams"][exam], 1):
                for reserve, task in ((False, item), (True, item["reserve"])):
                    candidates = expected_figures(day, exam, index, reserve)
                    actual = task.get("image")
                    if actual:
                        figures.add(actual)
                    if (actual or candidates) and actual not in candidates:
                        role = "reserve" if reserve else "main"
                        issues.append(f"Day {day:02d} {exam} #{index} {role}: figure binding mismatch")
    for issue in issues:
        print("FAIL:", issue)
    print(f"Referenced figures: {len(figures)}; issues: {len(issues)}")
    raise SystemExit(bool(issues))


if __name__ == "__main__":
    main()
