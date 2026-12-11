
/* ================= CAD-369：物を隠して間仕切りを確かめる =================
   翔伍の困り事（2026-11-18）：間取りで物（キッチン・便器・浴槽・洗面台・
   下駄箱など）が被って、床や間仕切りが触れない・見えない。突き抜けや
   すき間といった間仕切りのズレを、物を隠して詳しく見て、その場で直したい。
   ・入口は間取りの上の列（#planBar）の「物を隠す」ボタン（切り替え式）。
     隠している間はボタンの文字が「物を出す」になり、押下表示も付く。
   ・隠す対象は設備（tenken）・建具（sashes）・照明（lights）。
     間仕切り・外壁・床・部屋の名前・突き抜け/すき間の印は残る。
   ・触る方も止める：pickCands の包みで建具（o）・設備（k）を候補から外し、
     照明の選択・状態変更も受けない。だから物のあった場所の床が触れて
     部屋の編集が開き、間仕切りは従来どおり選んで直せる。
   ・印のタップ：jointMarks が印の上に重ねた当たり判定（.jmHit369）を
     document の capture で先に受け、その間仕切りを選んで
     コントローラー（長さ寸法・壁まで伸ばす・形）を出す。
   ・間取りの画面を離れたら自動で戻す（ボタンは間取りの列にしか無い）。
   ・見るだけの切り替えで、見積・保存は一切変えない。 */
(function(){
  "use strict";
  var on369 = false;
  window.__hide369 = false;

  /* pickCands を包む：隠している間は建具（o）と設備（k）を候補から外す。
     間仕切り（p）・垂れ壁（r）は残す（fix289 と同じ包み方） */
  if (typeof pickCands === "function" && !pickCands.__w369){
    var origPC369 = pickCands;
    var wrappedPC369 = function(pt){
      var c = origPC369(pt);
      if (on369 && c && c.length) c = c.filter(function(x){ return x.t !== "o" && x.t !== "k"; });
      return c;
    };
    wrappedPC369.__w369 = 1;
    pickCands = wrappedPC369;
  }

  function btn369(){ return document.getElementById("hideFxBtn369"); }
  function syncBtn369(){
    var b = btn369(); if (!b) return;
    b.setAttribute("aria-pressed", String(on369));
    b.textContent = on369 ? "物を出す" : "物を隠す";
  }
  function set369(v, silent){
    on369 = !!v;
    window.__hide369 = on369;
    syncBtn369();
    if (on369){
      /* 隠れる物を掴んだまま・構えたままにしない */
      try { if (window.HB){ HB.__put = null; HB.__sashAct = null; HB.__ltAct = null; } } catch(e){}
      try { ltTool = null; } catch(e){}
      try { if (sel && (sel.t === "o" || sel.t === "k" || sel.t === "lt")) sel = null; } catch(e){}
      try { drawToolsUI(); } catch(e){}
    }
    try { drawPlan(); } catch(e){}
    try { drawSelBar(); } catch(e){}
    if (on369 && !silent){ try { toast("物を隠しました。間仕切りと床を確かめられます"); } catch(e){} }
  }

  function init369(){
    var b = btn369(); if (!b || b.__w369) return;
    b.__w369 = 1;
    b.addEventListener("click", function(){ set369(!on369); });
    syncBtn369();
  }

  /* 印のタップ：その間仕切りを選んでコントローラーを出す。
     本体の pointerdown（#plan の capture）より先に受けるため document の
     capture で受けて止める。pointerup / click も同じ場所では止めて、
     部屋バーのタップ判定などに渡さない。 */
  function markHit369(e){
    if (!on369) return null;
    var t = e.target && e.target.closest ? e.target.closest(".jmHit369") : null;
    return t || null;
  }
  document.addEventListener("pointerdown", function(e){
    var t = markHit369(e); if (!t) return;
    var i = +t.getAttribute("data-jp");
    e.stopPropagation(); e.preventDefault();
    if (typeof S === "undefined" || !S.parts2D || !S.parts2D[i]) return;
    sel = {t: "p", i: i};
    try { flashAt = Date.now(); } catch(er){}
    try { drawPlan(); } catch(er){}
    try { drawSelBar(); } catch(er){}
  }, true);
  document.addEventListener("pointerup", function(e){ if (markHit369(e)){ e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("click", function(e){ if (markHit369(e)){ e.stopPropagation(); e.preventDefault(); } }, true);

  init369();
  setInterval(function(){
    try {
      init369();
      /* 間取りの画面を離れたら自動で戻す（ボタンは間取りの列にしか無いため） */
      if (on369 && !(window.HB && HB.__pageM)) set369(false, true);
      /* 隠れている種類の物が選択されたままなら選択を落とす（構え直し等） */
      if (on369 && typeof sel !== "undefined" && sel && (sel.t === "o" || sel.t === "k" || sel.t === "lt")){
        sel = null;
        try { drawPlan(); } catch(e){}
        try { drawSelBar(); } catch(e){}
      }
      var b = btn369();
      if (b && b.getAttribute("aria-pressed") !== String(on369)) syncBtn369();
    } catch(e){}
  }, 700);
  HB.__hide369 = {on: function(){ return on369; }, set: set369};
})();
