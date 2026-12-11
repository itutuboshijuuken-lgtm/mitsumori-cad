
(function(){ "use strict";
  var TABS = ["床", "壁", "天井", "その他"], cur = "床";
  var previousMode;
  var labels = {"床":"床","壁":"壁","天井":"天井","部屋別":"部屋別","構造・外まわり":"構造・外装","その他":"その他"};
  var descriptions = {"床":"床の工事内容と仕上げ材を決めます。","壁":"壁の工事内容と仕上げ材を決めます。","天井":"天井の高さや仕上げ材を決めます。","部屋別":"全体と異なる仕上げや工事内容を、部屋ごとに指定できます。","構造・外まわり":"基礎・外壁・構造材を設定します。","その他":"建具や追加工事などを確認します。"};
  HB.__selectSpecTab557 = function(tab){ cur = tab; apply(); };

  var MAP = {"部屋ごとの設定":"部屋別","床の仕上げ":"床","床の仕上げ材":"床","壁の仕上げ材":"壁","左官の下地調整":"壁","天井の仕上げ材":"天井","既存の床（いま張ってある床）": "床", "床": "床", "床の範囲": "床", "床の見切り": "床", "壁": "壁", "天井": "天井", "天井の高さ（全体）": "天井", "回り縁は新規に回しますか": "天井", "基礎": "構造・外まわり", "基礎の立ち上がり（GLから）": "構造・外まわり", "屋根の重さ": "構造・外まわり", "モジュール（柱・間柱の基準）": "構造・外まわり", "耐力壁": "構造・外まわり", "外壁": "構造・外まわり", "足場": "構造・外まわり", "構造材の積算方法": "構造・外まわり", "部材ごとの樹種": "構造・外まわり"}; /* CAD-311: zoMat258 の「構造・外まわり」タブと振り分けを一致させる（hid254 の付け外しの喧嘩＝二重表示とスクロール巻き戻しの原因を無くす） */
  var TREE = "#rfWall,#rfCeil,#rfFloor,#rfCur,#rfWallMat,#rfCeilMat,#rfSakanBase,#rfMawari,#rfRooms";
  function vis(e){ return e.getClientRects().length > 0; }
  function isHdr(h){ return !h.closest("details") && !h.closest(TREE); }
  function keyOf(h){ return h.getAttribute("data-uxk") || (h.firstChild ? h.firstChild.textContent.trim() : h.textContent.trim()); }
  function groups(st){
    var hs = [].slice.call(st.querySelectorAll("h2")).filter(function(h){ return isHdr(h) && !h.classList.contains("ux-sub") && h.classList.contains("ux-h") && !h.classList.contains("screenTitle557"); }); /* CAD-569: 画面見出し（工事の仕様）は仕様グループの見出しではないので数えない（数えると modeSeg・タブバー・説明文まで「その他」グループの項目として巻き込まれ、hid254 で消えてしまう） */
    return hs.map(function(h){ var items = [], el = h.nextElementSibling;
      while (el && (el.tagName !== "H2" || el.classList.contains("ux-sub")) && el.tagName !== "DETAILS" && !el.classList.contains("ux-n") && ![].some.call(el.querySelectorAll("h2"), isHdr)){ items.push(el); el = el.nextElementSibling; }
      return {h: h, items: items}; });
  }
  function ensureBar(st){
    var bar = st.querySelector(":scope > .tabs254");
    if (bar) return bar;
    bar = document.createElement("div"); bar.className = "tabs254";
    bar.setAttribute("aria-label", "仕様の分類");
    TABS.concat("部屋別").forEach(function(t){ var b = document.createElement("button"); b.type = "button"; b.textContent = labels[t]; b.dataset.t254 = t; bar.appendChild(b); });
    var hint = document.createElement("p"); hint.id = "specHint557"; hint.className = "hint";
    bar.addEventListener("click", function(e){ var b = e.target.closest("button"); if (!b) return; cur = b.dataset.t254; apply(); try { window.scrollTo({top: 0}); } catch(x){} });
    var anchor = st.querySelector(":scope > .modeSeg") || st.querySelector(".modeSeg");
    if (anchor && anchor.parentNode === st) st.insertBefore(bar, anchor.nextSibling); else st.insertBefore(bar, st.firstChild);
    bar.after(hint);
    return bar;
  }
  function apply(){
    try {
      var st = document.getElementById("st4"); if (!st || !vis(st)) return;
      if (st.classList.contains("v840")) return;   /* CAD-840：新しい仕様の画面の時は、古いタブは動かさない */
      st.classList.add("on254");
      var bar = ensureBar(st);
      var mode = S.mode;
      if (mode !== previousMode){
        if (mode === "pt") cur = "その他";
        else if (previousMode === "pt" || (mode !== "rf" && cur === "部屋別") || (mode !== "zo" && cur === "構造・外まわり")) cur = "床";
        previousMode = mode;
      }
      bar.hidden = mode === "pt";
      var hint = document.getElementById("specHint557");
      hint.hidden = mode === "pt";
      if (hint.textContent !== descriptions[cur]) hint.textContent = descriptions[cur] || "";
      bar.querySelectorAll("button").forEach(function(b){
        var t = b.dataset.t254;
        b.hidden = t === "部屋別" && mode !== "rf";
        b.setAttribute("aria-pressed", String(t === cur));
      });
      groups(st).forEach(function(g){
        var tab = MAP[keyOf(g.h)] || "その他", show = (tab === cur);
        [g.h].concat(g.items).forEach(function(e){ e.classList.toggle("hid254", !show); e.classList.remove("ux-c"); });
      });
      st.querySelectorAll("details").forEach(function(d){ if (d.parentElement && d.parentElement.closest("details")) return; d.classList.toggle("hid254", cur !== "その他"); });
    } catch(e){}
  }
  /* 既存の「1つずつ開く」は閉じる働きを止める（中身は常に開いたまま） */
  var css = document.getElementById("ux235css"); if (css) css.textContent = css.textContent.replace(".ux-c{display:none!important}", ".ux-c{}");
  setInterval(apply, 400);
})();
