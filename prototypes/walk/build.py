"""Build an offline preview using a locally supplied, trusted CS inspection export."""
import argparse
import base64
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("snapshot", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
d = json.loads(args.snapshot.read_text(encoding="utf-8"))
rooms = [[f, t, u, d["results"][k]] for k, f, t, u, *_ in d["units"]]
assert len(set(u[2] for u in rooms)) == len(rooms)
assert all(len(r[3]) == len(d["names"]) == len(d["tr"]) for r in rooms)
fonts = root.parent / "crew-preview" / "easy" / "fonts"


def inline_font(match):
    data = (fonts / match[1]).read_bytes()
    return "url(data:font/woff2;base64," + base64.b64encode(data).decode() + ")"


css = re.sub(r"url\((.*?)\)", inline_font, (fonts / "fonts.css").read_text())
payload = json.dumps([rooms, d["names"], d["tr"]], ensure_ascii=False).replace("<", "\\u003c")
page = (root / "template.html").read_text().replace("/*FONTS*/", css).replace("/*DATA*/", payload)
args.output.write_text(page, encoding="utf-8")
