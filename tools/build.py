#!/usr/bin/env python3
"""見積即答CAD：部材（src/*.js）を index.html につなぐ道具（CAD-916 Opus 12/05）

・src/ の各ファイルの1行目に「// @block <名前>」と書く
・index.html の <script id="<名前>">…</script> の中身を、そのファイルの中身に入れ替える
・まだ無い部材は、index.html のいちばん最後に足す
・配るのは今まで通り index.html 1つ（GitHub Pages がそのまま配る）
使い方：python3 tools/build.py   （試すだけ：python3 tools/build.py --check）
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
idx = ROOT / "index.html"
s = idx.read_text(encoding="utf-8")
orig = s
for f in sorted((ROOT / "src").glob("*.js")):
    body = f.read_text(encoding="utf-8")
    m = re.match(r"//\s*@block\s+([\w-]+)", body)
    if not m:
        print("1行目に // @block 名前 が無い:", f.name); sys.exit(1)
    name = m.group(1)
    if "</script" in body.lower():
        print("部材の中に </script が入っている:", f.name); sys.exit(1)
    pat = re.compile(r'(<script id="%s">\n)(.*?)(\n</script>)' % re.escape(name), re.S)
    if len(pat.findall(s)) > 1:
        print("同じ名前の部材が2つある:", name); sys.exit(1)
    if pat.search(s):
        s = pat.sub(lambda mm: mm.group(1) + body.rstrip("\n") + mm.group(3), s, count=1)
    else:
        s = s.rstrip("\n") + '\n<script id="%s">\n%s\n</script>\n' % (name, body.rstrip("\n"))
    print("つないだ:", name)
if "--check" in sys.argv:
    print("変わる" if s != orig else "変わらない"); sys.exit(0)
if s != orig:
    idx.write_text(s, encoding="utf-8"); print("index.html を書き直した")
else:
    print("変わらない")
