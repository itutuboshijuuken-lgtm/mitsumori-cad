
/* ===== CAD-443（Opus）：手順ごとに、その手順の物だけさわれる（翔伍「分けた意味がない」）。⑤見直しでは全部さわれる。各手順に「次へ」。
   ①間仕切り＝間仕切り・垂れ壁だけ／②床＝部屋（床）だけ／③ドア窓＝ドア・窓だけ／④置く物＝置く物・家具だけ／⑤見直し＝全部。
   選ぶ候補（pickCands）を手順でしぼり、部屋の床バー・床の範囲は②⑤だけ開く。表示と入口だけ（データ・見積には触らない）。 */
(function(){
  "use strict";
  var NEXT = {part: ["floor", "②床へ"], floor: ["ds", "③ドア窓へ"], ds: ["put", "④置く物へ"], put: ["all", "⑤全部へ"], all: ["@7", "③室内図へ"]};
  function onM(){ var m = document.getElementById("stM"); return !!(m && !m.hidden && m.getClientRects().length && typeof HB !== "undefined" && HB.__pageM); }
  function st(){ try { return HB.__step399 ? HB.__step399() : "all"; } catch(e){ return "all"; } }
  function tut(){ try { return document.body.classList.contains("nbtutRun") || !!HB.__nbtut; } catch(e){ return false; } }
  HB.__lockRoom443 = function(){ if (!onM() || tut() || HB.__auto511) return false; var s = st(); return s === "part" || s === "ds" || s === "put"; };   /* CAD-511：押した物で手順が切り替わる形では、部屋はどの手順でも押せる */
  var ALLOW = {part: {p: 1, r: 1}, floor: {}, ds: {o: 1}, put: {k: 1}};
  if (typeof pickCands === "function" && !pickCands.__l443){
    var pc0 = pickCands;
    pickCands = function(){ var c = pc0.apply(this, arguments); try { if (onM() && !tut()){ var a = HB.__auto511 ? null : ALLOW[st()]; if (a && Array.isArray(c)) c = c.filter(function(x){ return x && a[x.t]; }); } } catch(e){} return c; };
    pickCands.__l443 = true;
  }
  var css = document.createElement("style");
  css.textContent = "#stM .mtools{position:relative}#stepGuide400{min-height:30px;display:flex;align-items:center;padding-right:120px!important;box-sizing:border-box}"
    + "#next443{position:absolute;right:6px;height:28px;z-index:9;border:0;border-radius:14px;background:#1a73e8;color:#fff;font-size:13.5px;font-weight:900;padding:0 12px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.2)}";
  document.head.appendChild(css);
  function btn(){
    var g = document.getElementById("stepGuide400"); if (!g || !onM()) { var b0 = document.getElementById("next443"); if (b0) b0.style.display = "none"; return; }
    var b = document.getElementById("next443");
    if (!b){ b = document.createElement("button"); b.id = "next443"; b.type = "button"; g.parentNode.appendChild(b);
      b.onclick = function(){ var n = NEXT[st()]; if (!n) return; if (n[0].charAt(0) === "@"){ var t = document.querySelector('.steps [data-step="' + n[0].slice(1) + '"]'); if (t) t.click(); } else if (HB.__setStep399) HB.__setStep399(n[0]); }; }
    var n = NEXT[st()]; b.style.display = n ? "" : "none"; if (n && b.textContent !== "次へ " + n[1] + " ▶") b.textContent = "次へ " + n[1] + " ▶";
    b.style.top = (g.offsetTop + (g.offsetHeight - 28) / 2) + "px";
  }
  setInterval(btn, 300); btn();
})();
