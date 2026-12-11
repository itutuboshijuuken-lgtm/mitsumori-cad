
/* ================= CAD-181：enclMode が残ったまま床レコードをタップした時の落下事故の修正 =================
囲みの文脈（enclMode）が残った状態で、部屋いっぱいに広がる床レコード
（rm 印の部屋タップ分・旧データの部屋埋め分）をタップすると、CAD-177 の
編集入口をすり抜け（rm スキップ／部屋いっぱいは免除）、#slotM の
短タップ処理が汎用の畳編集（enclStartEdit）に渡してしまう。実レコードの
st（"fl:…"）は畳状態表 TST に無いため drawEnclBar0 で TypeError に
なり（項目37の残り）、記録によっては汎用編集が開いて決定で fk が
落ちる事故にもつながる。
→ enclStartEdit を最外で包み、床レコードは汎用編集に決して渡さない。
代わりに囲みの文脈を落として、レコード中心へのタップを実イベントと
して流し直し、通常状態（enclMode 無し）と同じ行き先にする。 */
(function(){
"use strict";
function isFloorRec181(r){
  return !!(r && (r.fk || r.za || (r.st && String(r.st).indexOf("fl:") === 0)));
}
/* 流し直しの行き先（enclOff の後の通常経路がそのまま決める）:
   ・構え無し → CAD-176 の部屋の編集
   ・床チップ構え中 → ltPlanClick 経由の部屋タップ適用（CAD-170）
   ・床の文脈で囲みをタップ → CAD-177 の囲み編集（入口 a/a2）
   setTimeout で実タップの pointerup が終わってから流す（ピンチ判定や
   他の捕捉リスナーと重ならないため）。 */
function routeFloorTap181(r){
  var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  try { enclOff(); } catch(e){}
  setTimeout(function(){
    try {
      var svg = document.getElementById("plan"); if (!svg) return;
      var T = HB.__planT; if (!T) return;
      var pt = new DOMPoint(T.ox + cx * T.s, T.oy + cy * T.s).matrixTransform(svg.getScreenCTM());
      var x = Math.round(pt.x), y = Math.round(pt.y);
      var tgt = document.elementFromPoint(x, y) || svg;
      if (!tgt.closest || !tgt.closest("#plan")) tgt = svg;
      var po = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 181001, pointerType: "touch", isPrimary: true, button: 0, buttons: 0 };
      tgt.dispatchEvent(new PointerEvent("pointerdown", po));
      tgt.dispatchEvent(new PointerEvent("pointerup", po));
      tgt.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }));
    } catch(e){}
  }, 0);
}
/* 旧 enclStartEdit ラッパー（別名 _ese181・床レコードを汎用編集へ渡さない前段ガード）は段階1で blk02 の
   統合 enclStartEdit へ畳み込み済み（前段ガードとして取り込み）。判定はこの IIFE の局所（isFloorRec181・
   routeFloorTap181）を使うため、統合側が HB 経由で呼べる様に登録だけ残す（床レコードなら流し直して true、
   外れ・例外は false を返し統合側が本体へ進む＝元の try/catch＋尾呼び出しと一致。registry の94種には
   含めない HB 内部専用の口）。 */
HB.__eseGuard81 = function(kind, i){
    try {
      if (kind === "t"){
        var r = (typeof S !== "undefined" && S.tatami) ? S.tatami[i] : null;
        if (isFloorRec181(r)){ routeFloorTap181(r); return true; }
      }
    } catch(e){}
  return false;
};
})();
