#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
รวมโค้ดล่าสุดของ OB Bakery ทั้งหน้าบ้าน (ob-bakery-order) และหลังบ้าน (ob-bakery-dashboard)
เป็นไฟล์เดียว ob-bakery-latest.txt แล้วบันทึกลงโฟลเดอร์ Google Drive for Desktop

วิธีใช้ (รันจากโฟลเดอร์ไหนของ 2 โปรเจกต์ก็ได้):
    python sync_drive.py
    python sync_drive.py --out "D:\\อื่นๆ\\ob-bakery-sync"     (กำหนดโฟลเดอร์ปลายทางเอง)

หาโฟลเดอร์ Google Drive อัตโนมัติ: ตัวแปร OB_DRIVE_DIR → G:\\My Drive (ไล่ทุกไดรฟ์ D–Z)
→ ~/Google Drive/My Drive → ~/Library/CloudStorage/GoogleDrive-*/My Drive (Mac)
แล้วสร้างโฟลเดอร์ย่อย ob-bakery-sync ให้เองถ้ายังไม่มี

หมายเหตุ: ไฟล์นี้มีสูตร/ต้นทุนของหลังบ้านรวมอยู่ด้วย — เก็บใน Drive ส่วนตัวเท่านั้น ห้ามแชร์สาธารณะ
"""
import argparse
import datetime as dt
import glob
import os
import string
import subprocess
import sys

PROJECTS = ["ob-bakery-order", "ob-bakery-dashboard"]
PATTERNS = ["index.html", "js/*.js", "css/*.css", "gas/Code.gs", "firestore.rules"]
SKIP_DIRS = {"images", "assets", ".git", "node_modules"}
OUT_NAME = "ob-bakery-latest.txt"
SUB_DIR = "ob-bakery-sync"


def find_projects():
    """หาโฟลเดอร์ 2 โปรเจกต์: สคริปต์อยู่ในโปรเจกต์ไหนก็ได้ หรืออยู่ในโฟลเดอร์แม่ของทั้งคู่"""
    here = os.path.dirname(os.path.abspath(__file__))
    found = {}
    for base in (here, os.path.dirname(here), os.getcwd(), os.path.dirname(os.getcwd())):
        for name in PROJECTS:
            if name in found:
                continue
            for cand in (os.path.join(base, name), base if os.path.basename(base) == name else None):
                if cand and os.path.isfile(os.path.join(cand, "index.html")):
                    found[name] = cand
                    break
    return found


def git_info(path):
    try:
        out = subprocess.run(["git", "-C", path, "log", "-1", "--format=%h %ci %s"],
                             capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15)
        return out.stdout.strip() or "(ไม่มีข้อมูล git)"
    except Exception:
        return "(ไม่มีข้อมูล git)"


def collect(path):
    files = []
    for pat in PATTERNS:
        for f in sorted(glob.glob(os.path.join(path, pat))):
            rel = os.path.relpath(f, path).replace("\\", "/")
            if any(part in SKIP_DIRS for part in rel.split("/")[:-1]):
                continue
            if os.path.isfile(f) and rel not in [r for r, _ in files]:
                files.append((rel, f))
    return files


def find_drive_dir():
    env = os.environ.get("OB_DRIVE_DIR")
    if env:
        return env
    names = ["My Drive", "ไดรฟ์ของฉัน"]
    cands = []
    if os.name == "nt":
        for letter in "G" + "".join(c for c in string.ascii_uppercase if c not in "ABCG"):
            for n in names:
                cands.append(f"{letter}:\\{n}")
    home = os.path.expanduser("~")
    for n in names:
        cands.append(os.path.join(home, "Google Drive", n))
        cands += glob.glob(os.path.join(home, "Library", "CloudStorage", "GoogleDrive-*", n))
    cands.append(os.path.join(home, "Google Drive"))
    for c in cands:
        if os.path.isdir(c):
            return c
    return None


def main():
    # คอนโซล Windows (cp874) พิมพ์อีโมจิไม่ได้ → บังคับ utf-8 กันสคริปต์ล้มตอน print
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(description="รวมโค้ด OB Bakery ลง Google Drive")
    ap.add_argument("--out", help="โฟลเดอร์ปลายทาง (ข้ามการหา Google Drive อัตโนมัติ)")
    args = ap.parse_args()

    projects = find_projects()
    missing = [p for p in PROJECTS if p not in projects]
    if missing:
        print("⚠️ หาโปรเจกต์ไม่เจอ:", ", ".join(missing), "— ให้วาง 2 โฟลเดอร์ไว้ข้างกัน")
        if not projects:
            sys.exit(1)

    if args.out:
        out_dir = args.out
    else:
        drive = find_drive_dir()
        if not drive:
            print("❌ หาโฟลเดอร์ Google Drive ไม่เจอ (เปิดโปรแกรม Google Drive for Desktop หรือกำหนด --out / OB_DRIVE_DIR)")
            sys.exit(1)
        out_dir = os.path.join(drive, SUB_DIR)
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, OUT_NAME)

    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).strftime("%Y-%m-%d %H:%M (เวลาไทย)")
    blocks, toc, total_files = [], [], 0
    for name in PROJECTS:
        if name not in projects:
            continue
        for rel, f in collect(projects[name]):
            with open(f, "r", encoding="utf-8", errors="replace") as fh:
                text = fh.read()
            n_lines = text.count("\n") + (0 if text.endswith("\n") or not text else 1)
            toc.append(f"  {name}/{rel}  ({n_lines} บรรทัด)")
            blocks.append(f"\n=== FILE: {name}/{rel} ===\n{text}")
            total_files += 1

    header = [
        "OB Homemade Bakery — โค้ดล่าสุด (หน้าบ้าน + หลังบ้าน)",
        f"อัปเดต: {now}",
        "",
        "commit ล่าสุด:",
    ] + [f"  {n}: {git_info(projects[n])}" for n in PROJECTS if n in projects] + [
        "",
        "⚠️ มีสูตร/ต้นทุนหลังบ้าน — ไฟล์ส่วนตัว ห้ามแชร์สาธารณะ",
        "",
        f"สารบัญ ({total_files} ไฟล์):",
    ] + toc + [""]

    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(header) + "".join(blocks))

    kb = os.path.getsize(out_path) / 1024
    print(f"✅ บันทึกแล้ว: {out_path}")
    print(f"   รวม {total_files} ไฟล์ · {kb:,.1f} KB")


if __name__ == "__main__":
    main()
