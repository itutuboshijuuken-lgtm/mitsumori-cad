#!/usr/bin/env python3
"""見積帳（mitsumoricho.html）から、CADの中の書類（src/parts/027_shoruiSrc.txt）を作る（CAD-1219）

CADの［書類］は、見積帳をそのまま中に入れた物（base64）。違いは、ホーム画面アイコンの2行が無いだけ。
見積帳を直す時は mitsumoricho.html だけを直して、これを回す（027 を手で作らない・片方だけ直さない）。

使い方：python3 tools/shorui.py          （027 を作り直す。そのあと python3 tools/build.py）
        python3 tools/shorui.py --check  （合っているかだけ見る。合っていなければ 1 で終わる）
"""
import base64, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
ICON = '<link rel="apple-touch-icon" href="icon-DOC-white-180.png">\n<link rel="icon" href="icon-DOC-white-512.png">\n'
s = (ROOT / "mitsumoricho.html").open(encoding="utf-8", newline="").read()
if s.count(ICON) != 1:
    print("見積帳の頭に、ホーム画面アイコンの2行が見つからない（1回だけあるはず）"); sys.exit(1)
b64 =base64.b64encode(s.replace(ICON, "", 1).encode("utf-8")).decode("ascii")
part = ROOT / "src" / "parts" / "027_shoruiSrc.txt"
old = part.open(encoding="ascii", newline="").read() if part.exists() else ""
if "--check" in sys.argv:
    if old.strip() != b64:
        print("CADの中の書類（027_shoruiSrc.txt）が、見積帳（mitsumoricho.html）と合っていない → python3 tools/shorui.py"); sys.exit(1)
    print("CADの中の書類：見積帳と同じ"); sys.exit(0)
if old == b64:
    print("CADの中の書類：変わりなし")
else:
    part.open("w", encoding="ascii", newline="").write(b64)
    print("CADの中の書類を作り直した（%d 字）。次に python3 tools/build.py" % len(b64))
