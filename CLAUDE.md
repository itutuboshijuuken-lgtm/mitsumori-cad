# 見積即答CAD の作業の決まり（どのページの Claude も読む）

返事は必ず日本語。翔伍は英語が読めない。

## 見回り（バグを自動で見つける仕組み。設計 test/見回りの設計.md）
1. 作業の最初：`git fetch -q origin mimawari --depth=1 && git show origin/mimawari:kekka.md` を読む。［止める級］があれば最初に翔伍に一言。
2. 公開の前：`git pull --rebase` → ぶつかったら index.html は手で直さず、部材を合わせる → `python3 tools/build.py` → `node test/mimawari.mjs`（約40秒）→ きれいなら公開。
   - きれいなら1行しか出ない。だめなら10行まで（くわしくは test/out/kekka.md）。
3. 「直した所に関係する所だけ試す」（12/05 の決まり）はそのまま。速い見回りは、それに足す物。
4. 見積の数量・紙の一覧が変わる直しは `node test/mimawari.mjs --kijun "理由"` で控えを作り直し、出た文をコミットの「見積の差：」に貼る。理由なしで控えを更新しない。
5. 翔伍が見つけたバグを直したら、同じバグを捕まえる網の目を test/ami/ に1つ足す。コミットに `型：①〜⑦`（設計 §1）と `網：<足した網の目>` か `網：なし（理由）` を書く。
6. 前からある不具合（借金）を直したら、test/kijun/shakkin.txt のその行を消す。隠れたエラーが減ったら --kijun で kakureta.txt を作り直す。
7. 公開したら、GitHub の「配る」が終わったのを確かめてから「公開しました」と言う。
8. 翔伍から ［おかしい所を知らせる］ のファイル（okashii-houkoku-…json）が届いたら：`node test/mimawari.mjs --ie <ファイル>` でその家のまま見回り → 直したら `--ie-ireru <ファイル> <名前>` で基準の家に入れて、ずっと見張る（住所・名前は自動で抜く。入れた後に中を確かめる）。
9. 毎晩の全部（--all）は GitHub で回る（約17分）。手元で全部を回すのは使用量が多いので、頼まれた時だけ。
10. 骨組み（柱・梁・小屋・基礎・階の高さ）を直したら、網6「大工の決まり・骨組み」が見る（設計 §6 網6）。網6（test/ami/08_daiku.mjs）か口の kozo()・hone() を直した時は `node test/tame/daiku.mjs`（約20秒）で、網が壊れていないかを確かめる。階の高さは `kaidaka1208()` を呼ぶ（自分で足し算しない）。

## 直し方
- アプリの中身は src/ の部材を直す。index.html を直接直さない（README.md）。
- 公開のたびに version.json と src/parts/515_upd855.js の番号をそろえる。
- 見回りの口は src/mimawari.js（window.MIMAWARI）。アプリの関数名を変えた時は、ここも直す。
