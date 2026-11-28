"""Encrypt locally supplied private day banks with the existing release key.
Run from repository root; never commit the input JSON or key."""
import argparse, base64, json, os, zlib
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from release_chronburg import AAD, ROOT, decode_bank, validate_day
from getpass import getpass
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("inputs",nargs="+",type=Path)
    args=parser.parse_args()
    secret=os.environ.get("CHRONBURG_RELEASE_KEY") or getpass("Existing CHRONBURG_RELEASE_KEY: ")
    decode_bank(secret)
    key=base64.b64decode(secret,validate=True)
    pending=[]
    for src in args.inputs:
        payload=json.loads(src.read_text(encoding="utf-8"))
        day=payload["day"]
        if day not in (8,9): raise ValueError("Only days 8 and 9 are supported")
        validate_day(payload,day)
        record={"version":1,"timezone":"Europe/Moscow","days":{str(day):{"release_date":f"2026-12-{day:02d}","payload":payload}}}
        nonce=os.urandom(12)
        plain=zlib.compress(json.dumps(record,ensure_ascii=False).encode())
        encrypted=AESGCM(key).encrypt(nonce,plain,AAD)
        assert AESGCM(key).decrypt(nonce,encrypted,AAD)==plain
        dest=ROOT/"data"/"locked"/f"day{day:02d}-2026.enc.json"
        if dest.exists(): raise FileExistsError(dest)
        pending.append((dest,{"version":1,"scheme":"aes-256-gcm+zlib","nonce":base64.b64encode(nonce).decode(),"ciphertext":base64.b64encode(encrypted).decode()}))
    for dest,obj in pending:
        dest.write_text(json.dumps(obj,indent=2)+"\n",encoding="utf-8")
        print("Encrypted:",dest.relative_to(ROOT))
if __name__=="__main__": main()
