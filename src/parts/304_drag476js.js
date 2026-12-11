
/* ===== CAD-476（じゅうちゃん）：置く物の置き方・動かし方の統一（本人の確定仕様 2026-11-21）
   ・普段は触っても動かない。動かせるのは「置く時」と「長押しでつかんでいる間」だけ
   ・置いた直後の物は、選択が続いている間だけ長押しなしでつかめる（HB.__grab476）
   ・間仕切り（定番の部屋の壁も含む）と照明のドラッグ移動は本体側の編集で有効化し、ここは移動の下請けと見張り
   ・壁への吸着は CAD-474 の snapBox474 / snapTenken474 をそのまま使う ===== */
function movePart476(q, dx, dy){
  try {
    var b = bbox();
    var x0 = Math.min(q.x1, q.x2), x1 = Math.max(q.x1, q.x2), y0 = Math.min(q.y1, q.y2), y1 = Math.max(q.y1, q.y2);
    dx = Math.max(b.x0 - x0, Math.min(b.x1 - x1, dx));
    dy = Math.max(b.y0 - y0, Math.min(b.y1 - y1, dy));
    q.x1 += dx; q.x2 += dx; q.y1 += dy; q.y2 += dy;
  } catch(e){}
}
function moveLight476(o, dx, dy){
  try { var b = bbox(); o.x = Math.max(b.x0, Math.min(b.x1, o.x + dx)); o.y = Math.max(b.y0, Math.min(b.y1, o.y + dy)); } catch(e){}
}
(function(){
  "use strict";
  HB.__grab476 = null;
  var last = null;
  setInterval(function(){
    try {
      if (typeof S === "undefined" || !S) return;
      var c = { k: (S.tenken || []).length, o: (S.sashes || []).length, l: (S.lights || []).length };
      if (last && typeof sel !== "undefined" && sel){
        if ((sel.t === "k" && c.k > last.k && sel.i === c.k - 1) || (sel.t === "o" && c.o > last.o && sel.i === c.o - 1) || (sel.t === "lt" && c.l > last.l && sel.i === c.l - 1)) HB.__grab476 = sel.t + sel.i;   /* CAD-477：照明も見張り対象に */
      }
      if (HB.__grab476 && (typeof sel === "undefined" || !sel || sel.t + sel.i !== HB.__grab476)) HB.__grab476 = null;
      /* CAD-500：置いた直後・ドラッグや矢印で直した直後は長押しなしでつかめる。最後に触ってから3秒たったら固定（長押しでないと動かない） */
      if (HB.__grab476 !== key500){ key500 = HB.__grab476; at500 = Date.now(); }
      if (HB.__grab476 && typeof dragging !== "undefined" && dragging) at500 = Date.now();
      if (HB.__grab476 && Date.now() - at500 > 3000){ HB.__grab476 = null; key500 = null; }
      last = c;
    } catch(e){}
  }, 150);
  var key500 = null, at500 = 0;
  document.addEventListener("pointerdown", function(e){ try { if (e.target.closest && e.target.closest("#selBar [data-ar], #selBar button, #chips434 button")){ at500 = Date.now(); if (Date.now() < (HB.__fFree498 || 0)) HB.__fFree498 = Date.now() + 3000; } } catch(er){} }, true);
  ["pointerup", "pointercancel"].forEach(function(t){ document.addEventListener(t, function(){ if (HB.__grab476) at500 = Date.now(); }, true); });
})();
