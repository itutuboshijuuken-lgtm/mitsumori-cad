#!/usr/bin/env python3
"""見積即答CAD：部材（src/）を index.html につなぐ道具（CAD-916 Opus 12/05 → CAD-1069 小分け 12/11）

部材は2種類あります。
・src/*.js（CAD-916〜の新しい機能）：1行目に「// @block <名前>」。
  index.html の <script id="<名前>"> の中身を入れ替える。まだ無い部材は index.html のいちばん最後に足す。
・src/parts/NNN_<名前>.js / .css / .txt（CAD-1069 で index.html から取り出した物）：
  NNN は index.html の中の並び順（読みやすくするためだけ）。<名前> が <script id> / <style id> の名前。
  中身は1文字も足さずに、そのまま入れる（1行目の決まりは無い）。
配るのは今まで通り index.html 1つ（GitHub Pages がそのまま配る）。
使い方：python3 tools/build.py      （試すだけ：python3 tools/build.py --check）
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
idx = ROOT / "index.html"
s = idx.open(encoding="utf-8", newline="").read()
orig = s
TAG = re.compile(r'<(script|style)([^>]*)>(.*?)</\1>', re.S)
ID = re.compile(r'\bid="([^"]+)"')

want = {}      # 名前 -> (タグ, 中身, ファイル名, 足してよいか)
def put(name, tag, body, fname, append):
    if name in want:
        print("同じ名前の部材が2つある:", name, want[name][2], fname); sys.exit(1)
    if ("</" + tag) in body.lower():
        print("部材の中に </%s が入っている:" % tag, fname); sys.exit(1)
    want[name] = (tag, body, fname, append)

for f in sorted((ROOT / "src").glob("*.js")):
    body = f.read_text(encoding="utf-8")
    m = re.match(r"//\s*@block\s+([\w-]+)", body)
    if not m:
        print("1行目に // @block 名前 が無い:", f.name); sys.exit(1)
    put(m.group(1), "script", "\n" + body.rstrip("\n") + "\n", f.name, True)

for f in sorted((ROOT / "src" / "parts").glob("*")):
    if f.is_dir():
        # 大きい部材を中身ごとに分けた物（CAD-1070〜）：フォルダの中のファイルを名前の順にそのままつなぐ（間に何も足さない）
        m = re.match(r"\d+_(.+)$", f.name)
        if not m:
            continue
        ps = sorted(p for p in f.iterdir() if p.suffix in (".js", ".css"))
        if not ps or len({p.suffix for p in ps}) != 1:
            print("フォルダの中が空か、.js と .css が混ざっている:", f.name); sys.exit(1)
        tag = "style" if ps[0].suffix == ".css" else "script"
        put(m.group(1), tag, "".join(p.open(encoding="utf-8", newline="").read() for p in ps), "parts/" + f.name + "/", False)
        continue
    m = re.match(r"\d+_(.+)\.(js|css|txt)$", f.name)
    if not m:
        continue
    tag = "style" if m.group(2) == "css" else "script"
    # 中身はそのまま（改行も足さない）。newline="" で \r\n もそのまま読む
    put(m.group(1), tag, f.open(encoding="utf-8", newline="").read(), "parts/" + f.name, False)

seen = set()
def rep(mm):
    im = ID.search(mm.group(2))
    if not im or im.group(1) not in want:
        return mm.group(0)
    name = im.group(1)
    tag, body, fname, _ = want[name]
    if mm.group(1) != tag:
        print("タグの種類がちがう:", fname); sys.exit(1)
    if name in seen:
        print("index.html に同じ名前が2つある:", name); sys.exit(1)
    seen.add(name)
    return "<%s%s>%s</%s>" % (tag, mm.group(2), body, tag)
s = TAG.sub(rep, s)

for name, (tag, body, fname, append) in want.items():
    if name in seen:
        continue
    if not append:
        print("index.html に場所が無い部材:", fname); sys.exit(1)
    s = s.rstrip("\n") + '\n<script id="%s">%s</script>\n' % (name, body)
    print("足した:", name)

print("部材の数:", len(want))
if "--check" in sys.argv:
    print("変わる" if s != orig else "変わらない"); sys.exit(0)
if s != orig:
    idx.open("w", encoding="utf-8", newline="").write(s); print("index.html を書き直した")
else:
    print("変わらない")
