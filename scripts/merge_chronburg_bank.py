"""Merge existing encrypted envelopes and new private payloads without changing existing tasks."""
import base64, json, os, zlib
from pathlib import Path
from datetime import date
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from release_chronburg import ROOT, LOCKED, AAD, decode_bank, validate_day

def main():
    secret = os.environ["CHRONBURG_RELEASE_KEY"]
    bank = decode_bank(secret)
    existing = json.loads(json.dumps(bank["days"]))
    incoming = json.loads(os.environ["DAYS_PRIVATE"])
    if not isinstance(incoming, list) or not incoming:
        raise ValueError("Expected nonempty list of private day payloads")
    seen = set()
    for payload in incoming:
        day = payload["day"]
        if type(day) is not int or not 2 <= day <= 24 or day in seen:
            raise ValueError("Invalid or duplicate incoming day")
        seen.add(day)
        validate_day(payload, day)
        record = {"release_date": date(2026, 12, day).isoformat(), "payload": payload}
        if str(day) in existing and existing[str(day)]["payload"] != payload:
            raise ValueError(f"Refusing to overwrite existing day {day}")
        bank["days"][str(day)] = record
    for d, rec in existing.items():
        assert bank["days"][d] == rec
    for d, rec in bank["days"].items():
        day = int(d)
        assert rec["release_date"] == date(2026, 12, day).isoformat()
        validate_day(rec["payload"], day)
    assert all(str(d) in bank["days"] for d in range(2,25)), 'Complete bank requires days 2–24'
    key = base64.b64decode(secret, validate=True)
    nonce = os.urandom(12)
    plain = zlib.compress(json.dumps(bank, ensure_ascii=False).encode())
    encrypted = AESGCM(key).encrypt(nonce, plain, AAD)
    assert json.loads(zlib.decompress(AESGCM(key).decrypt(nonce, encrypted, AAD))) == bank
    envelope = {"version":1,"scheme":"aes-256-gcm+zlib","nonce":base64.b64encode(nonce).decode(),"ciphertext":base64.b64encode(encrypted).decode()}
    LOCKED.write_text(json.dumps(envelope,indent=2)+"\n",encoding="utf-8")
    for day in range(4,25):
        (LOCKED.parent / f"day{day:02d}-2026.enc.json").unlink(missing_ok=True)
    assert decode_bank(secret)==bank
    print("Unified encrypted bank verified; days:", ", ".join(sorted(bank["days"],key=int)))
if __name__ == "__main__":
    main()
