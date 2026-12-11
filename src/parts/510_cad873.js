
/* CAD-873（翔伍 12/2「開くたびに新築になる。前開いた画面から始まらない」）：
   今の現場と画面（図面・室内・見積・仕様・カタログ）を覚え（端末＋クラウド）、次に開いた時にそこから始める。
   ・起動直後は覚えない（まっさらの画面で上書きしないため）。戻し終わるか、触られるか、15秒たってから覚え始める。
   ・戻すのは起動直後の1回だけ。その前に画面を触ったら、触った方を優先して戻さない。 */
(function(){
  var KEY = "cad873-last", T0 = Date.now(), done = false, touched = false, lastKey = "";
  function where(){
    try { var c = document.getElementById("cat849"); if (c && c.style.display !== "none" && c.getBoundingClientRect().height > 50) return "cat"; } catch(e){}
    try { if (window.EST721 && EST721.isOpen()) return "est"; } catch(e){}
    try { if (window.SPEC730 && SPEC730.isOpen()) return "spec"; } catch(e){}
    try { if (window.RITTAI && RITTAI.isOpen()) return "walk"; } catch(e){}
    try { return "s" + step; } catch(e){ return ""; }
  }
  var NAME = { cat: "カタログ", est: "見積", spec: "仕様", walk: "室内（立体）", s1: "最初の画面（工事の種類・形を決める）", s2: "図面" };
  function name(k){ k = k || where(); return NAME[k] || (k ? "手順の画面（" + k + "）" : "不明"); }
  function ok(last){ try { return !!(last && last.pj && last.s && PJ.list.some(function(x){ return x.id === last.pj; })); } catch(e){ return false; } }
  function restore(last){
    if (done) return; done = true;
    if (touched || window.__w843join || /#w843=/.test(String(location.hash || "")) || !ok(last)) return;   /* CAD-904（Fable）：一緒に歩くリンクで入る時は、前回の現場に戻さない（入った家が別の家に替わっていた） */
    try {
      if (PJ.cur !== last.pj){ save(); PJ.cur = last.pj; LSs("zochiku-projects-v1", PJ); loadProject(last.pj); }
      go(S.mode === "pt" ? 4 : S.edges ? 2 : 1);
      var k = last.s;
      setTimeout(function(){
        try {
          if (k === "est" && window.EST721) EST721.open();
          else if (k === "spec" && window.SPEC730) SPEC730.open();
          else if (k === "walk" && window.RITTAI) RITTAI.open();
          else if (k === "cat" && window.CATV849) CATV849.open();
          else if (/^s[1-6]$/.test(k) && S.edges && +k.slice(1) !== step) go(+k.slice(1));
        } catch(e){}
      }, 500);
    } catch(e){}
  }
  ["pointerdown", "keydown"].forEach(function(t){ window.addEventListener(t, function(e){ if (e.isTrusted && !(e.target && e.target.closest && e.target.closest("#ai863p,#ai873f,#ai863btn"))) touched = true; }, true); });
  setTimeout(function(){ var l = null; try { l = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){} if (ok(l)) restore(l); }, 900);
  setInterval(function(){
    if (!done){
      if (window.__cl873 !== undefined){ restore(window.__cl873); }
      else if (touched || Date.now() - T0 > 15000) done = true;
      return;
    }
    var k = where(), key; try { key = PJ.cur + "|" + k; } catch(e){ return; }
    if (!k || key === lastKey) return; lastKey = key;
    try { localStorage.setItem(KEY, JSON.stringify({ pj: PJ.cur, s: k, at: Date.now() })); } catch(e){}
    try { if (typeof schedCloud === "function") schedCloud(); } catch(e){}
  }, 1000);
  window.CAD873 = { where: where, name: name };
})();
