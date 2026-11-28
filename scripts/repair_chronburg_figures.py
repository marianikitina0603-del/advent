"""Repair only three verified figure paths in the unified encrypted bank."""
import base64, json, os, zlib, copy
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from release_chronburg import ROOT, LOCKED, AAD, decode_bank, validate_day

secret = os.environ["CHRONBURG_RELEASE_KEY"]
bank = decode_bank(secret)
before = copy.deepcopy(bank)
fixes = [(3, 0, False, "assets/pic/oge_osn/oge_03_01.png"),
         (5, 1, False, "assets/pic/oge_osn/oge_05_02.png"),
         (5, 1, True, "assets/pic/oge_reserve/oge_r_05_02.png")]
for day, index, reserve, path in fixes:
    assert not (ROOT / f"data/day{day:02d}.json").exists(), "Already published; refusing change"
    assert (ROOT / path).is_file()
    item = bank["days"][str(day)]["payload"]["exams"]["oge"][index]
    old = before["days"][str(day)]["payload"]["exams"]["oge"][index]
    if reserve:
        item, old = item["reserve"], old["reserve"]
    item["image"] = path
    old["image"] = path
    print(f"Verified figure: day {day}, task {index+1}, reserve={reserve}")
assert before == bank
for day, record in bank["days"].items():
    validate_day(record["payload"], int(day))
key = base64.b64decode(secret, validate=True)
nonce = os.urandom(12)
cipher = AESGCM(key).encrypt(nonce, zlib.compress(json.dumps(bank, ensure_ascii=False).encode()), AAD)
LOCKED.write_text(json.dumps({"version":1,"scheme":"aes-256-gcm+zlib","nonce":base64.b64encode(nonce).decode(),"ciphertext":base64.b64encode(cipher).decode()}, indent=2)+"\n", encoding="utf-8")
assert decode_bank(secret) == bank
