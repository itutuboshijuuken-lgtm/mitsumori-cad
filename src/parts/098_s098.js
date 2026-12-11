
/* CAD-162: 完成図（⑥）の中で、立体図と室内図（室内の展開）を別々の画面にする。
   従来は seg の「立体・室内図」ボタン1つの中に、立体（#pvIsoCard）と室内（#roomBar＋#elevBox＋fx系）が
   小さな「立体で見る／4面で見る」トグルで同居していた。seg に「立体図」「室内図」の入口を分け、
   S.roomView（iso/elev）＋ #st6 の data-v162 で出し分ける。データ形式・計算は無変更。
   手順バーの「室内図」(data-step=7)／「完成図」(data-step=6) は従来どおり roomView を切り替えるので、
   描画のたび＋定期に同期すれば、そのまま正しい方の画面になる。 */
(function(){
  "use strict";
  var st6 = function(){ return document.getElementById("st6"); };
  var segBtns = function(){ var s = document.getElementById("pvSeg"); return s ? Array.prototype.slice.call(s.querySelectorAll("[data-pv]")) : []; };
  function curView(){
    var s = st6(); if (!s) return "iso";
    try { if (HB.__bf129 && HB.__bf129.on()) return "before"; } catch(e){}
    if (s.classList.contains("pvOn")) return "plan";
    try { if (typeof elevOn === "function" && elevOn()) return "room"; } catch(e){}
    // CAD-171: 部屋が選ばれていないのに roomView="elev" のままだと、drawElev 側は
    // 立体を出す側（ elevOn=false ）なのに data-v162 が "room" になり、CSS で立体が
    // 消えて両方の図が出なくなる（「全部」チップで部屋を外した時・保存状態の入口）。
    // 室内図は「部屋が選ばれている時だけ」にし、未選択なら立体図に倒して揃える。
    try { if (typeof S !== "undefined" && S.roomView === "elev" && typeof selRoom === "function" && selRoom()) return "room"; } catch(e){}
    return "iso";
  }
  var healing162 = false;
  function sync162(){
    var s = st6(); if (!s) return;
    var v = curView();
    if (v === "iso" || v === "room") s.setAttribute("data-v162", v); else s.removeAttribute("data-v162");
    segBtns().forEach(function(b){ var want = String(b.dataset.pv === v); if (b.getAttribute("aria-pressed") !== want) b.setAttribute("aria-pressed", want); });
    // 出し分けの本体は drawElev() が付ける hidden 属性（立体の親と回転行）。
    // seg 以外の経路で立体に戻った時など、立体画面なのに hidden が残っていたら
    // drawRoom() を一度呼んで付け外しを正させる（自己修復）。
    try {
      if (!healing162 && v === "iso"){
        var iso = document.getElementById("iso");
        if (iso && iso.parentNode && iso.parentNode.hidden){ healing162 = true; try { drawRoom(); } catch(e){} healing162 = false; }
      }
    } catch(e){}
  }
  function pickRoom(){
    try { if (!selRoom()){ var R = roomsCalc(); if (R && R.rooms && R.rooms.length) S.roomPt = R.rooms[0].p; } } catch(e){}
  }
  var seg = document.getElementById("pvSeg");
  if (seg) seg.addEventListener("click", function(e){
    var t = e.target && e.target.closest ? e.target.closest("[data-pv]") : null;
    if (!t) return;
    var pv = t.dataset.pv, s = st6();
    try {
      if (pv === "iso"){ S.roomView = "iso"; save(); if (s) s.classList.remove("pvOn"); try { drawRoom(); } catch(e2){} sync162(); try { drawIso(); } catch(e2){} }
      else if (pv === "room"){ S.roomView = "elev"; pickRoom(); save(); if (s) s.classList.remove("pvOn"); sync162(); try { drawRoom(); } catch(e2){} }
    } catch(err){}
    setTimeout(sync162, 0); setTimeout(sync162, 80);
  }, true);
  /* 旧 drawIso／drawRoom ラッパー（別名 oIso／oRoom・後段で sync162）は段階1で blk02 の統合
     drawIso／drawRoom へ畳み込み済み（後段として取り込み）。sync162 はこの IIFE の局所関数のため、
     統合側が HB 経由で呼べる様に登録だけ残す（次の1行。registry の94種には含めない HB 内部専用の口。
     登録位置は旧ラッパーと同じで、この後の sync162() 初期呼び出しより前）。 */
  HB.__sync162 = sync162;
  setInterval(sync162, 500);
  sync162();
  HB.__v162 = { view: curView, sync: sync162 };
})();
