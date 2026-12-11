
/* CAD-131: 間取り画面で、道具なしのストロークや図面に重なる要素から始まるストロークも
   ブラウザに奪われないための保険。CAD-130 のモジュールを置き換える。
   (1) 間取り表示中は文書スクロールをロック (body.dlock は go() が付け外し。
       html には overflow を付けない: 付けるとヘッダーのメニューと図面の重なりで
       ヒットテストが反転し、メニューのボタンが押せなくなるため)。
   (2) 間取り表示中 (__pageM) は、#stM 内と浮動要素 (#closeAllFloat / .toast)
       から始まる touch の touchmove を、道具の有無を問わず preventDefault する。
       #drawnList と #modal の中は、シート側のスクロールに任せて除外する。
   (3) 重なる要素にも touch-action:none を付ける。
   ①描く画面は内容が画面より縦に長いので文書ロックはせず、#draw の常時ネット (CAD-130) のまま。
   タップ・ボタン・入力には触らない (touchmove のみを止める)。 */
(function(){
  "use strict";
  var st = document.createElement("style");
  st.id = "cad131Sty";
  st.textContent = [
    "body.dlock{overflow:hidden!important}",
    "#slotM{touch-action:none}",
    "#stM .mtools{touch-action:none}",
    "#planBar{touch-action:none}",
    "#stM #selBar{touch-action:manipulation!important}",
    "#stM #enclBar{touch-action:manipulation!important}",
    "#closeAllFloat{touch-action:none!important}",
    ".toast{touch-action:none!important}"
  ].join("\n");
  document.head.appendChild(st);
  var draw = document.getElementById("draw");
  if (draw) draw.addEventListener("touchmove", function(e){ e.preventDefault(); }, {passive: false});
  document.addEventListener("touchmove", function(e){
    if (!HB.__pageM) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#drawnList") || t.closest("#modal")) return;
    if (t.closest("#selBar") || t.closest("#enclBar")) return;
    if (t.closest("#stM") || t.closest("#closeAllFloat") || t.closest(".toast")) e.preventDefault();
  }, {passive: false});
  HB.__gest130 = true;
  HB.__gest131 = true;
})();
