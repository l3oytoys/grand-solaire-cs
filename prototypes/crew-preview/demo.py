"""Run a disposable, synthetic copy of the Easy prototype. No CS login or live data."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import time

ROOT = Path(__file__).resolve().parent


def sample():
    now = int(time.time() * 1000)
    return {
        "at": now,
        "T": {"ti": "ปูน / กระเบื้อง", "pa": "สี", "el": "ไฟฟ้า", "pl": "ประปา"},
        "tr": ["ti", "pa", "el", "pl"],
        "names": ["ผนัง · ระเบียง", "ฝ้า · ห้องนอน", "สวิตช์ · ทางเข้า", "อ่างล้างหน้า · ห้องน้ำ"],
        "units": [[4, "401", "x0-1"], [4, "402", "1x-0"], [10, "1001", "-0x1"], [10, "1002", "01-0"]],
        "jobs": [
            [0, 0, "ti", "demo-wall", "ตัวอย่าง · เก็บผิวผนัง", [], now],
            [1, 1, "pa", "demo-paint", "ตัวอย่าง · สีไม่เรียบ", [], now],
            [2, 2, "el", "demo-switch", "ตัวอย่าง · สวิตช์เอียง", [], now],
        ],
        "logs": [[0, 3, "pl", "demo-log", True, [], now]],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=3197)
    args = parser.parse_args()
    with TemporaryDirectory(prefix=".demo-", dir=ROOT) as temp:
        target = Path(temp)
        web = target / "gs-design" / "easy"
        shutil.copytree(ROOT / "easy", web)
        for icon in ("gs-logo.png", "gs-logo-gold.png", "apple-touch-icon.png", "favicon.png"):
            shutil.copyfile(ROOT.parents[1] / "public" / icon, web / icon)
        server = target / "scratch" / "easycf"
        server.mkdir(parents=True)
        shutil.copyfile(ROOT / "tools" / "server.py", server / "server.py")
        (server / "runtime.json").write_text('{"env": {}}', encoding="utf-8")
        (server / "cache.json").write_text(json.dumps(sample()), encoding="utf-8")
        print(f"Synthetic demo on http://127.0.0.1:{args.port}/easy/?id=site", flush=True)
        try:
            subprocess.run([sys.executable, "server.py", str(args.port)], cwd=server, check=True)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
