
/* CAD-272 バグ1: シートの位置付けを「表示が切り替わった瞬間」にやる。
   従来は 150ms/300ms の tick 任せで、切り替わってから次の tick まで位置が古く、
   カテゴリ行（grpSub）が跳ねたり、開いた直後に一瞬上の方へ描かれたりした。
   MutationObserver は描画の前に走るので、切り替わった最初の描画から正しい位置になる。
   計算式は sheet260 の tick と同じ（下タブの高さ＋開いているシートの最大高さ）。 */
(function(){ "use strict";
  function vis(e){ return e && e.getClientRects().length > 0; }
  function setB(el, v){ if (el.style.getPropertyValue("bottom") !== v || el.style.getPropertyPriority("bottom") !== "important") el.style.setProperty("bottom", v, "important"); }
  function pos272(){ try {
    var tt = document.getElementById("toolTabs"); if (!tt || !vis(tt)) return;
    var bh = tt.offsetHeight, mh = 0, any = false;
    ["toolCh","toolCh2","toolCh3"].forEach(function(id){ var sh = document.getElementById(id); if (sh && vis(sh)){ any = true; if (sh.offsetHeight > mh) mh = sh.offsetHeight; setB(sh, bh + "px"); } });
    var gs = document.getElementById("grpSub");
    if (gs && vis(gs)) setB(gs, (bh + (any ? mh : 0)) + "px");
  } catch(e){} }
  var mo = new MutationObserver(function(){ pos272(); });
  ["toolCh","toolCh2","toolCh3","grpSub"].forEach(function(id){ var el = document.getElementById(id); if (el) mo.observe(el, { attributes: true, attributeFilter: ["hidden", "class"], childList: true }); });
  pos272();
})();
