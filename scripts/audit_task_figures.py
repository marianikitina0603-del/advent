"""Private-runner audit; never prints task conditions or answers."""
import os
from pathlib import Path
from release_chronburg import decode_bank, ROOT, expected_counts
bank=decode_bank(os.environ.get("CHRONBURG_RELEASE_KEY",""))
issues=[]; seen=set()
for day in range(2,25):
    rec=bank["days"].get(str(day))
    if not rec:
        issues.append(f"Day {day}: missing encrypted bank")
        continue
    for exam, count in expected_counts(day).items():
        tasks=rec["payload"]["exams"][exam]
        if len(tasks)!=count: issues.append(f"Day {day} {exam}: {len(tasks)} tasks, expected {count}")
        for i,item in enumerate(tasks,1):
            for reserve,t in ((False,item),(True,item.get("reserve") or {})):
                folder=exam+("_reserve" if reserve else "_osn")
                stem=(f"oge_{'r_' if reserve else ''}{day:02d}_{i:02d}" if exam=="oge" else f"ege_{'r_' if reserve else ''}{day}_{i}")
                candidates=list((ROOT/"assets/pic"/folder).glob(stem+".*"))
                actual=t.get("image")
                if actual: seen.add(actual)
                if candidates and actual not in [p.relative_to(ROOT).as_posix() for p in candidates]: issues.append(f"Day {day} {exam} #{i} reserve={reserve}: figure binding mismatch")
                if actual and not (ROOT/actual).is_file(): issues.append(f"Day {day} {exam} #{i}: missing figure")
for issue in issues: print("WARN:",issue)
print(f"Referenced figures: {len(seen)}; issues: {len(issues)}")
raise SystemExit(bool(issues))
