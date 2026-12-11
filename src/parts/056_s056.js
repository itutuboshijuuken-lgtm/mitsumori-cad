
/* ---------- CAD-87：なぞる専用ページへの切り替えを廃止（CAD-8のenclFocusは撤去）＋図面まわりのボタンを図面の外へ ----------
   ・「なぞる」を押しても、画面は切り替わらない。ヘッダー・タブ・道具はそのまま、図面の大きさも位置も変わらない。
   ・#enclBar は #stM の下に重ねて出す（フローから外す）ので、バーやシートが出ても図面の枠は一切動かない。
   ・戻る/進む・＋−全体・☰・1階・方位は、図面の上のバー（#planBar）に並べ、図面には重ねない。 */
(function(){
  const st = document.createElement("style"); st.id = "cad87Sty";
  /* CAD-213: 道具の列（#planBar）の中身の合計幅がバーの幅を超え、右端のボタンが
     見切れていた（390px画面で中身471px＞バー378px。本人の実機報告 2026-11-13
     22:19）。折り返しを許可し、入りきらない分は次の段に回して全ボタンを画面内に
     収める。あわせてボタンの横幅と余白を少し詰める（高さ38pxは維持）。 */
  st.textContent = "#planBar{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:0 2px;min-height:38px;flex-wrap:wrap;row-gap:4px}"
    + "#planBar .pbG{display:flex;gap:2px;align-items:center;flex-wrap:wrap;row-gap:4px;max-width:100%}"
    + "#planBar button{width:31px;height:38px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.95);font-size:18px;font-weight:900;color:var(--ai)}"
    + "#planBar #flBtn{width:auto;padding:0 5px}"
    + "#planBarCmp{flex:1;display:flex;align-items:center;justify-content:center;min-width:28px}"
    + "#stM #enclBar{position:absolute;left:6px;right:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:7;background:transparent;border:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}";
  document.head.appendChild(st);
})();
