
/* ---------- CAD-730：新しい画面の仕様（2026-11-27 Claude/Opus）----------
   ・［メニュー］→［仕様］で、新しい画面の1枚に仕様を出す（下に［◀ 図面］［見積を見る］）。
   ・中身は今の仕様の画面そのもの（CAD-254 のタブ：床／壁／天井／部屋別／構造・外装／その他、CAD-259 のシンプル／本職こだわり）。ボタン・計算・保存は今までと同じ。
   ・前の画面の仕様をこの画面の中に移して見せ、閉じると元に戻す。工事の種類の切り替え・題・下の「見積を見る」は、新しい画面の物があるので隠す。保存キーは増やさない。 */
(function(){
  "use strict";
  if (window.SPEC730) return;
  var V = null, home = null;
  function frame(){
    if (V) return V;
    var st = document.createElement("style");
    st.textContent = "#spec730 #st4{display:block!important;padding:0 2px 10px}#spec730 #st4 .modeSeg,#spec730 #st4 .note639,#spec730 #st4 .screenTitle557,#spec730 #st4 > .row:last-of-type{display:none!important}";
    document.head.appendChild(st);
    var box = document.createElement("div"); box.id = "spec730";
    box.style.cssText = "position:fixed;inset:0;z-index:2147483050;display:none;flex-direction:column;background:var(--bg,#F7F9FC);color:var(--ink,#18202A)";
    var top = document.createElement("div"); top.style.cssText = "padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:#fff;border-bottom:1px solid var(--line,#DCE3EB);font-size:12px;color:var(--sub,#5B6673);font-weight:700";
    top.dataset.ttl1107 = "仕様"; top.textContent = ((typeof mode1107 === "function") ? mode1107()[1] : "見積即答CAD") + "　仕様";   /* CAD-1109：題は現場の種類 */
    var mid = document.createElement("div"); mid.id = "spec730mid"; mid.style.cssText = "flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;padding:4px 12px 20px";
    var bot = document.createElement("div"); bot.style.cssText = "display:flex;gap:8px;align-items:center;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 6px);background:#fff;border-top:1px solid var(--line,#DCE3EB)";
    var B = "flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    var b1 = document.createElement("button"); b1.type = "button"; b1.textContent = "◀ 図面"; b1.style.cssText = B; b1.onclick = close;
    var sp = document.createElement("span"); sp.style.flex = "1";
    var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = "見積を見る"; b2.style.cssText = B + ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)"; b2.onclick = function(){ close(); try { EST721.open(); } catch(e){} };
    bot.appendChild(b1); bot.appendChild(sp); bot.appendChild(b2);
    box.appendChild(top); box.appendChild(mid); box.appendChild(bot); document.body.appendChild(box);
    V = { box: box, mid: mid }; return V;
  }
  function open(){
    var st4 = document.getElementById("st4"); if (!st4) return;
    try { if (window.KAKU2) KAKU2.off(); } catch(e){}
    try { if (typeof go === "function") go(4); } catch(e){}
    var v = frame();
    if (st4.parentNode !== v.mid){ home = { p: st4.parentNode, n: st4.nextSibling }; v.mid.appendChild(st4); }
    st4.hidden = false; v.box.style.display = "flex"; v.open = true; v.mid.scrollTop = 0;
  }
  function close(){
    if (!V) return;
    var st4 = document.getElementById("st4");
    if (st4 && home && home.p){ try { home.p.insertBefore(st4, home.n); } catch(e){ home.p.appendChild(st4); } }
    V.box.style.display = "none"; V.open = false;
    try { if (window.ZUMEN && !ZUMEN.isOpen()) ZUMEN.open(); } catch(e){}
  }
  window.SPEC730 = { v: 2, open: open, close: close, isOpen: function(){ return !!(V && V.open); } };
})();
