# mitsumori-cad

見積即答CAD（伍星住建）の公開場所です。

## 公開のきまり（CAD-855〜）
公開のたびに、`src/parts/515_upd855.js` の `var V = "CAD-番号"` と `version.json` の番号をそろえる（開いている人のアプリが自動で新しい版に切り替わる）。

## 直し方（CAD-1069〜 小分け）
- アプリの中身は `src/` の部材のファイルを直す。**index.html を直接直さない**（`python3 tools/build.py` で部材から作り直すので、直接の直しは消える）
- 直したら `python3 tools/build.py` を回して、index.html と部材を一緒にコミットする
- 部材の一覧と中身の説明は `src/README.md` と `src/parts/一覧.md`
- 配るのは今まで通り index.html 1つ
