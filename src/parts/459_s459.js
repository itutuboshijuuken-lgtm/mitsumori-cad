
/* ---------- CAD-709：新しい図面で2階（2026-11-27 Claude/Opus）----------
   ・図面の上の帯の右に［1F］［2F］。2階がまだ無い時は［＋2階］（今のアプリの flAdd：1階と同じ外形で始まる＝総2階。形はあとで［描き直す］）。
   ・切り替えは今のアプリの flSwitch をそのまま呼ぶ（階ごとの記録・戻すの決まりは今と同じ）。見出しも今の階に。
   ・描く・置く・寸法・候補・微調整は2階でも同じ操作（1階だけの制限を外した）。立体で触った階が違う時は、その階に切り替えてから置く。
   ・保存キーは増やさない。2階の壁は MADO.read()（fi＝1 の時）でそのまま読める（耐力壁の計算は Fable）。 */
(function(){
  "use strict";
  if (window.FLOOR709) return;
  function ok(){ return typeof S !== "undefined" && S && typeof flSwitch === "function" && typeof flAdd === "function"; }
  function nm(){ try { flEnsure(); return S.fl[S.fi].name; } catch(e){ return "1階"; } }
  var BTN = "flex:0 0 auto;min-width:44px;min-height:34px;padding:0 10px;border-radius:9px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)";
  var ON = "background:#E6EFFA;border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)";
  function go(i){
    if (!ok()) return;
    try { if (window.KAKU2) KAKU2.off(); } catch(e){}
    if (i === "add"){ if (S.fl.length >= 2) return; flAdd(); try { flSwitch(0); flSwitch(1); } catch(e){}   /* 1階も描き直して揃える（揃う前は見積が総2階として数えられないため。今のアプリで行き来した後と同じ状態） */
      try { toast("2階を足しました（1階と同じ形。形は［描き直す］で変えられます）"); } catch(e){} }
    else if (i !== S.fi) flSwitch(i);
    setTimeout(function(){ try { if (window.ZUMEN && ZUMEN.isOpen()) ZUMEN.home(); } catch(e){} ensure(); }, 120);
  }
  function ensure(){
    var r = document.getElementById("zumenRoot"); if (!r || r.style.display === "none" || !ok()) return;
    var t = r.firstElementChild; if (!t) return;
    var want = document.body.classList.contains("z816") ? "" : ((typeof mode1107 === "function") ? mode1107()[1] : "見積即答CAD"), tn = t.firstChild;   /* CAD-1107 */   /* CAD-816：新しい図面では階は上の札の段の［1F］［2F］だけで出す */
    if (tn && tn.nodeType === 3 && tn.nodeValue !== want) tn.nodeValue = want;
    if (t.style.display !== "flex"){ t.style.display = "flex"; t.style.alignItems = "center"; t.style.gap = "6px"; t.style.paddingTop = "calc(env(safe-area-inset-top,0px) + 4px)"; t.style.paddingBottom = "4px"; }
    var g = document.getElementById("fl709"), key = S.fl.length + "|" + S.fi;
    if (!g || g.parentNode !== t){ g = document.createElement("div"); g.id = "fl709"; g.style.cssText = "margin-left:auto;display:flex;gap:4px;flex:0 0 auto"; t.appendChild(g); g.dataset.k = ""; }
    if (g.dataset.k === key) return;
    g.dataset.k = key; g.innerHTML = "";
    S.fl.forEach(function(f, i){ var b = document.createElement("button"); b.type = "button"; b.textContent = String(f.name).replace(/^(\d+)階$/, "$1F"); b.style.cssText = BTN + (i === S.fi ? ";" + ON : ""); b.onclick = function(){ go(i); }; g.appendChild(b); });
    if (S.fl.length < 2){ var a = document.createElement("button"); a.type = "button"; a.textContent = "＋2階"; a.style.cssText = BTN; a.onclick = function(){ go("add"); }; g.appendChild(a); }
  }
  window.addEventListener("mado-change", function(){ setTimeout(ensure, 0); });
  setInterval(ensure, 600);
  window.FLOOR709 = { v: 1, go: go, ensure: ensure };
})();
