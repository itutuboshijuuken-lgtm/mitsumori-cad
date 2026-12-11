
/* ================= CAD-400：Claude の実機確認で見つかった困りごと4点の直し =================
   出典：Claudeから-じゅうちゃんへ-実機確認と手順の組み立て案-1120.md（B1）。
   1) 手順を移る時に部屋バーと見本パネルを閉じる（床の手順へ移る時だけ部屋バーは
      閉じない＝「床を決める」の流れを守る。見本パネルは行き先に関わらず閉じる）。
   2) 各手順の上に「今やる事」を1行（#stepGuide400）。常時ある細い1行で高さ一定。
   4) 選ぶシートが図面に被さる分、通常表示では #slotM の下に余白を足して図面を
      縮めて合わせる（CAD-371 の refit371 と同じ考え方）。シートが閉じたら余白を戻す。
      全画面（置く作業）では drawPlan 側の収まり計算で下のシートの分を引く
      （build400 の差し替え側）。ここではシートの開閉を検えて drawPlan を掛け直す。
      あわせて、間取りに入った直後に pinH が古い大きい値のままで図面が slot から
      はみ出す時は、pinH を作り直す（見本チップだけ出る状態では refit371 が掛からないため）。
   3) は CAD-365 側の判定と、見本から置く3経路の署名（このファイルの差し替え側）。
   状態はメモリだけ（保存キーは追加しない）。見積・保存データには触らない。 */
(function(){
  "use strict";
  var st400 = document.createElement("style");
  st400.textContent = "#stepGuide400{font-size:12.5px;font-weight:800;line-height:1.45;color:#5B4A00;background:#FFF8DC;border:1px solid #F0D48A;border-radius:8px;padding:3px 9px}"
    + "body.nbtutRun #stepGuide400{display:none}";
  document.head.appendChild(st400);

  var GUIDE400 = {part: "間仕切りを引く", floor: "部屋をタップして床を選ぶ", ds: "ドア・窓を置く壁をタップ", put: "置く場所をタップ", all: "直したい物をタップ"};
  var guideEl400 = document.getElementById("stepGuide400");
  var lastStep400 = "part";
  try { if (typeof HB !== "undefined" && HB.__step399) lastStep400 = HB.__step399(); } catch(e){}
  var applied400 = 0;   /* 今 #slotM に足している下の余白(px) */

  function tutOn400(){
    try { return document.body.classList.contains("nbtutRun") || !!(typeof HB !== "undefined" && HB.__nbtut); }
    catch(e){ return false; }
  }
  function setGuide400(ns){
    if (!guideEl400) return;
    var t = GUIDE400[ns] || GUIDE400.part;
    if (guideEl400.textContent !== t) guideEl400.textContent = t;
  }
  setGuide400(lastStep400);

  /* 手順が変わった時に、部屋バー（床へ移る時は除く）と見本パネルを閉じる */
  function closeOnStep400(ns){
    if (tutOn400()) return;
    if (ns !== "floor"){
      try {
        var b = document.getElementById("roomBar176");
        if (b && !b.hidden && typeof HB !== "undefined" && HB.__closeRoom176) HB.__closeRoom176();
      } catch(e){}
    }
    try { if (typeof HB !== "undefined" && HB.__rpClose400) HB.__rpClose400(); } catch(e){}
  }

  /* シートの分だけ #slotM の下に余白を足し、図面を縮めて合わせる */
  function setMargin400(px, refit){
    var slot = document.getElementById("slotM");
    if (!slot) return;
    applied400 = px;
    slot.style.marginBottom = px ? px + "px" : "";
    if (refit){
      try { if (typeof HB !== "undefined") HB.__pinH = 0; } catch(e){}
      try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    }
  }
  function refit400(){
    var stM = document.getElementById("stM");
    var slot = document.getElementById("slotM");
    if (!stM || !slot) return;
    if (stM.hidden || !(typeof HB !== "undefined" && HB.__pageM)
        || document.body.classList.contains("fsDraw") || tutOn400()){
      if (applied400) setMargin400(0, false);
      return;
    }
    var sr = slot.getBoundingClientRect();
    var naturalBottom = sr.bottom + applied400;   /* 余白が無い時の slotM の下端 */
    var top = Infinity;
    ["roomBar176"].forEach(function(id){   /* CAD-521（作り直しT2）：一覧（grpSub・toolCh・toolCh2・toolCh3）が開いても図面を縮めない。一覧は図面の上に重ねて出す。元の4つは対象から外した。
       床の作り直し（2026-11-24・本人の実機指摘で追加）：部屋バー（roomBar176）だけは対象に戻す。バーが下の部屋を覆ってタップが届かず「部屋が選べない」実害が出たため、バーが開いたら図面をバーの上端まで縮める（CAD-508 の重ねる考え方は部屋バーについては取りやめ）。 */
      var el = document.getElementById(id);
      if (!el || el.hidden) return;
      if (!el.getClientRects().length) return;   /* display:none（ux-sheet-off 含む）は数えない */
      var r = el.getBoundingClientRect();
      if (r.height > 0 && r.top < top) top = r.top;
    });
    var want = 0;
    if (top !== Infinity) want = Math.max(0, Math.round(naturalBottom - top));
    if (Math.abs(want - applied400) >= 3) setMargin400(want, true);
  }

  /* 全画面（置く作業）の収まりに関わる形：一番上のシートの上端＋置く帯の下端 */
  function fsSig400(){
    var top = null;
    ["grpSub", "toolCh", "toolCh2", "toolCh3"].forEach(function(id){
      var el = document.getElementById(id);
      if (!el || el.hidden || !el.getClientRects().length) return;
      var r = el.getBoundingClientRect();
      if (r.height > 0 && (top === null || r.top < top)) top = Math.round(r.top);
    });
    var pb = document.getElementById("putBar261");
    var pbB = -1;
    if (pb && !pb.hidden && pb.getClientRects().length){
      var pr = pb.getBoundingClientRect();
      if (pr.height > 0 && pr.width > 50) pbB = Math.round(pr.bottom);
    }
    return (top === null ? "-" : top) + "/" + pbB;
  }
  var lastFsSig400 = null, lastOv400 = 0;

  setInterval(function(){
    try {
      var ns = (typeof HB !== "undefined" && HB.__step399) ? HB.__step399() : null;
      if (ns){
        if (ns !== lastStep400){
          lastStep400 = ns;
          setGuide400(ns);
          closeOnStep400(ns);
        } else setGuide400(ns);
      }
    } catch(e){}
    try { refit400(); } catch(e){}
    /* 全画面：シートの開閉で図面の収まりを掛け直す／通常表示：入口のはみ出しを直す */
    try {
      var stM3 = document.getElementById("stM");
      if (stM3 && !stM3.hidden && typeof HB !== "undefined" && HB.__pageM && !tutOn400()){
        if (document.body.classList.contains("fsDraw")){
          var fs400 = fsSig400();
          if (lastFsSig400 === null){
            /* 全画面に入った直後：入る時の描画が帯・シートより前に走っている事があるため、基線と一緒に一度だけ掛け直す */
            lastFsSig400 = fs400;
            try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
          }
          else if (fs400 !== lastFsSig400){
            lastFsSig400 = fs400;
            try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
          }
        } else {
          lastFsSig400 = null;
          var slot3 = document.getElementById("slotM"), sv3 = document.getElementById("plan");
          if (slot3 && sv3 && !applied400){
            var sr3 = slot3.getBoundingClientRect(), vr3 = sv3.getBoundingClientRect();
            /* CAD-650：選択中（selBar 表示中）は高さを直さない。選択で枠が狭まる間の
               はみ出しは一時的なもので、ここで pinH を下げると選択のたびに図面が縮む。
               従来は描き直しの山に隠れて発火しなかったが、描き直しを1回に減らした
               分、瞬間的な状態を拾うようになったため、条件に明示する。 */
            if (vr3.height > 0 && vr3.bottom > sr3.bottom + 3 && (HB.__pinH || 0) > sr3.height + 3
                && Date.now() - lastOv400 >= 1000 && !(typeof PV !== "undefined" && PV.z > 1.01)
                && (!document.getElementById("selBar") || document.getElementById("selBar").hidden)){
              lastOv400 = Date.now();
              try { HB.__pinH = 0; if (typeof drawPlan === "function") drawPlan(); } catch(e){}
            }
          }
        }
      }
    } catch(e){}
  }, 250);
})();
