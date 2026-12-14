
/* ===== CAD-889/890（じゅうちゃん）：ありえない収まり対策＋道具の表示（翔伍の指示 2026-12-03）
   1) 壁の重なり防止：間仕切りを動かして他の壁（間仕切り・外壁）と同一直線上で重なったら元の位置に戻す。
   2) 描いた壁が既存の壁と重なっていたら取り消す。
   3) 狭さ・重なりの警告：内法600mm以下の所と重なった壁を赤い警告で出す（❌で閉じるまで出しっぱなし）。
      CAD-890で物差しを修正：間仕切りは継ぎ目で小さい記録に分かれているため、そのまま測ると
      向かい合う長さが450mm未満に割れて見落とす。同じ線上でつながる記録を1本に寄せてから測る
      （古い方の確認 HB.__gap430 は描いたままの長い線で測っていた）。 */
(function(){
  "use strict";
  var WALL = 130, LSKEY = "w889-dismiss-v1", lastSig = "__init__";
  function isRemove(q){ try { return typeof pState === "function" && pState(q) === "remove"; } catch(e){ return false; } }
  function overlapLen(a, b){
    var ah = Math.abs(a.y1 - a.y2) < 1, bh = Math.abs(b.y1 - b.y2) < 1;
    if (ah !== bh) return 0;
    if (ah){ if (Math.abs(a.y1 - b.y1) > 2) return 0; return Math.min(Math.max(a.x1, a.x2), Math.max(b.x1, b.x2)) - Math.max(Math.min(a.x1, a.x2), Math.min(b.x1, b.x2)); }
    if (Math.abs(a.x1 - b.x1) > 2) return 0; return Math.min(Math.max(a.y1, a.y2), Math.max(b.y1, b.y2)) - Math.max(Math.min(a.y1, a.y2), Math.min(b.y1, b.y2));
  }
  function outerSegs(){ var P = []; try { P = pts(); } catch(e){} var L = []; for (var i = 0; i < P.length; i++){ var a = P[i], c = P[(i + 1) % P.length]; L.push({x1: a[0], y1: a[1], x2: c[0], y2: c[1]}); } return L; }
  function hitsOverlap(q){
    var L = (S.parts2D || []).filter(function(z){ return z !== q && !isRemove(z) && !z.auto1012; }).concat(outerSegs());   /* CAD-1021：対面キッチンの自動の腰壁は、上に描いた壁に場所をゆずる（保存の時に空いた所へ合わせ直す） */
    for (var i = 0; i < L.length; i++){ if (overlapLen(q, L[i]) > 2) return true; }
    return false;
  }
  function wrapMove(name){
    var orig = window[name]; if (typeof orig !== "function" || orig.__w889) return;
    var w = function(q, dx, dy){
      var s = {x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2};
      orig(q, dx, dy);
      try { if (!isRemove(q) && hitsOverlap(q)){ q.x1 = s.x1; q.y1 = s.y1; q.x2 = s.x2; q.y2 = s.y2; } } catch(e){}
    };
    w.__w889 = true;
    try { window[name] = w; } catch(e){}
  }
  function wrapGap(){
    if (!window.HB || typeof HB.__gap430 !== "function" || HB.__gap430.__w889) return;
    var g0 = HB.__gap430;
    var gw = function(segs){
      var bad = false;
      try { (segs || []).forEach(function(q){ if (!isRemove(q) && hitsOverlap(q)) bad = true; }); } catch(e){}
      if (bad){ try { document.getElementById("undoBtn").click(); } catch(e){} try { toast("壁が重なっています。そこには描けません"); } catch(e){} return; }
      return g0(segs);
    };
    gw.__w889 = true; HB.__gap430 = gw;
  }
  /* 同じ線上でつながる記録を1本に寄せる（継ぎ目で割れた間仕切りを、描いた姿に戻して測るため） */
  function runs(list){
    var groups = {};
    list.forEach(function(z){
      var h = Math.abs(z.y1 - z.y2) < 1, v = Math.abs(z.x1 - z.x2) < 1; if (!h && !v) return;
      var at = h ? Math.round(z.y1) : Math.round(z.x1);
      var key = (h ? "h" : "v") + ":" + at;
      var lo = h ? Math.min(z.x1, z.x2) : Math.min(z.y1, z.y2), hi = h ? Math.max(z.x1, z.x2) : Math.max(z.y1, z.y2);
      (groups[key] = groups[key] || []).push({lo: lo, hi: hi, at: at, h: h});
    });
    var out = [];
    Object.keys(groups).forEach(function(k){
      var arr = groups[k].sort(function(a, b){ return a.lo - b.lo; }), cur = null;
      arr.forEach(function(s){
        if (cur && s.lo <= cur.hi + 2) cur.hi = Math.max(cur.hi, s.hi);
        else { cur = {lo: s.lo, hi: s.hi, at: s.at, h: s.h}; out.push(cur); }
      });
    });
    return out.map(function(r){ return r.h ? {x1: r.lo, y1: r.at, x2: r.hi, y2: r.at} : {x1: r.at, y1: r.lo, x2: r.at, y2: r.hi}; });
  }
  function dismissed(){ try { return JSON.parse(localStorage.getItem(LSKEY) || "[]"); } catch(e){ return []; } }
  function scan(){
    var spots = [], seen = {};
    var raw = (S.parts2D || []).filter(function(z){ return !isRemove(z); });
    /* 重なりは生の記録同士で見る（寄せると消えてしまうため） */
    raw.forEach(function(q){
      for (var i = 0; i < raw.length; i++){
        var z = raw[i]; if (z === q) continue;
        if (overlapLen(q, z) > 2){
          var ck = "c:" + Math.round(Math.min(q.x1, q.x2)) + "," + Math.round(Math.min(q.y1, q.y2)) + "," + Math.round(Math.max(q.x1, q.x2)) + "," + Math.round(Math.max(q.y1, q.y2));
          if (!seen[ck]){ seen[ck] = 1; spots.push({k: ck, coinc: true, b: [Math.min(q.x1, q.x2), Math.min(q.y1, q.y2), Math.max(q.x1, q.x2), Math.max(q.y1, q.y2)]}); }
          break;
        }
      }
    });
    /* 狭さは寄せた1本同士で見る */
    var merged = runs(raw);
    var L = outerSegs().concat(merged);
    merged.forEach(function(q){
      var h = Math.abs(q.y1 - q.y2) < 1;
      var lo = h ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), hi = h ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2), at = h ? q.y1 : q.x1;
      var best = null, bestAt = 0, bestOv = 0, bestHi = 0;
      L.forEach(function(z){
        if (z === q) return;
        var zh = Math.abs(z.y1 - z.y2) < 1, zv = Math.abs(z.x1 - z.x2) < 1; if (h ? !zh : !zv) return;
        var zlo = h ? Math.min(z.x1, z.x2) : Math.min(z.y1, z.y2), zhi = h ? Math.max(z.x1, z.x2) : Math.max(z.y1, z.y2);
        var ov = Math.min(hi, zhi) - Math.max(lo, zlo);
        var zat = h ? z.y1 : z.x1, d = Math.abs(zat - at);
        if (ov >= 450 && d > 2 && (best === null || d < best)){ best = d; bestAt = zat; bestOv = Math.max(lo, zlo); bestHi = Math.min(hi, zhi); }
      });
      if (best !== null){
        var inner = best - WALL;
        if (inner <= 600){
          var nk = "n:" + Math.round((at + bestAt) / 2) + ":" + Math.round(bestOv) + ":" + Math.round(best);
          if (!seen[nk]){ seen[nk] = 1; spots.push({k: nk, inner: Math.max(0, Math.round(inner)), b: h ? [bestOv, Math.min(at, bestAt), bestHi, Math.max(at, bestAt)] : [Math.min(at, bestAt), bestOv, Math.max(at, bestAt), bestHi]}); }
        }
      }
    });
    return spots;
  }
  /* CAD-893（Claude・金曜検査）：赤い帯は図面に被っていた（翔伍の決まり「パネルは図面に被らない」）。
     警告は上の題の札（見積即答CAD の所）にオレンジの札で出し、図面には場所をオレンジの枠（実線）で囲む（CAD-894：赤は「消す」の色なので使わない）。札を押すと説明と［この警告を消す］ */
  function svg893(){ return document.querySelector('#zumenRoot svg[aria-label="平面図"]'); }
  function mark893(show){
    var sv = svg893(); if (!sv) return;
    var g = sv.querySelector("#w889mk"), sig = show.map(function(s){ return s.k; }).join("|");
    if (g && g.getAttribute("data-sig") === sig && g.parentNode === sv && sv.lastChild === g) return;
    if (g) g.remove();
    if (!show.length) return;
    var NS = "http://www.w3.org/2000/svg";
    g = document.createElementNS(NS, "g"); g.id = "w889mk"; g.setAttribute("data-sig", sig); g.setAttribute("pointer-events", "none");
    show.forEach(function(sp){
      if (!sp.b) return;
      var pad = 120, r = document.createElementNS(NS, "rect");
      r.setAttribute("x", sp.b[0] - pad); r.setAttribute("y", sp.b[1] - pad);
      r.setAttribute("width", Math.max(0, sp.b[2] - sp.b[0]) + pad * 2); r.setAttribute("height", Math.max(0, sp.b[3] - sp.b[1]) + pad * 2);
      r.setAttribute("rx", 60); r.setAttribute("fill", "rgba(232,116,12,.12)"); r.setAttribute("stroke", "#E8740C");   /* CAD-894：赤は「消す」の色なのでオレンジ */
      r.setAttribute("stroke-width", "3"); r.setAttribute("vector-effect", "non-scaling-stroke");   /* 点線は「撤去」の印と同じになるので、実線にする */
      g.appendChild(r);
    });
    sv.appendChild(g);
  }
  function title893(){ var L = document.querySelectorAll(".bar h1"); for (var i = 0; i < L.length; i++){ if ((/見積即答CAD/.test(L[i].textContent || "") || L[i].hasAttribute("data-md1107")) && L[i].getClientRects().length) return L[i];   /* CAD-1109：題が現場の種類（新築など）になったので、その札も見る */ } for (i = 0; i < L.length; i++){ if (L[i].getAttribute("data-w893")) return L[i]; } return null; }
  function pill893(show){
    var pill = document.getElementById("w893pill"), h1 = title893();
    if (!show || !show.length){ if (pill) pill.remove(); if (h1 && h1.getAttribute("data-w893")){ h1.style.display = ""; h1.removeAttribute("data-w893"); } return; }
    if (!h1) return;
    var coinc = show.filter(function(s){ return s.coinc; }).length;
    var txt = coinc ? "⚠ 壁が重なっています" : "⚠ 狭い所" + (show.length > 1 ? " " + show.length + "か所" : "があります");
    if (!pill || pill.parentNode !== h1.parentNode){
      if (pill) pill.remove();
      pill = document.createElement("button"); pill.type = "button"; pill.id = "w893pill";
      pill.style.cssText = "flex:0 1 auto;min-width:0;min-height:40px;padding:0 12px;border-radius:999px;font:inherit;font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      pill.style.setProperty("background", "#E8740C", "important"); pill.style.setProperty("color", "#fff", "important"); pill.style.setProperty("border", "2px solid #E8740C", "important");
      h1.parentNode.insertBefore(pill, h1.nextSibling);
      pill.onclick = function(){ sheet893(); };
    }
    pill.textContent = txt;
    try { pill.style.order = getComputedStyle(h1).order; } catch(e){}
    h1.style.display = "none"; h1.setAttribute("data-w893", "1");
  }
  var cur893 = [];
  function sheet893(){
    var show = cur893; if (!show.length) return;
    var m = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!m || !mb) return;
    var coinc = show.filter(function(s){ return s.coinc; });
    var msg;
    if (coinc.length) msg = "<b>壁が重なっています。</b>このままだと見積が二重になります。図面のオレンジの枠の所で、どちらか1本を消してください。";
    else { var w = 1e9; show.forEach(function(s){ if (s.inner < w) w = s.inner; });
      msg = "<b>狭い所があります。</b>向かい合う壁との間が <b>内法 約" + fmt(w) + "mm</b> です（図面のオレンジの枠の所）。人が正面で通るには <b>60cm（600mm）以上</b>が目安です。"; }
    mb.innerHTML = "<h3>" + (coinc.length ? "壁の重なり" : "狭い所") + "</h3><p style='font-size:15px;line-height:1.6'>" + msg + "</p>" +
      (coinc.length ? "" : "<p class='hint'>収納など、わざと狭くしている時は［この警告を消す］を押してください。</p>") +
      "<div style='display:flex;gap:8px;margin-top:10px'>" +
      (coinc.length ? "" : "<button type='button' class='btn' id='w893dis' style='flex:1;min-height:48px'>この警告を消す</button>") +
      "<button type='button' class='btn' id='w893x' style='flex:1;min-height:48px'>閉じる</button></div>";
    m.hidden = false;
    document.getElementById("w893x").onclick = function(){ m.hidden = true; };
    var dz = document.getElementById("w893dis");
    if (dz) dz.onclick = function(){
      var d = dismissed(); show.forEach(function(s){ if (!s.coinc && d.indexOf(s.k) < 0) d.push(s.k); });
      try { localStorage.setItem(LSKEY, JSON.stringify(d.slice(-200))); } catch(e){}
      m.hidden = true; lastSig = "__init__"; render();
    };
  }
  function render(){
    try {
      var old = document.getElementById("w889bar"); if (old) old.remove();
      var zo = false; try { zo = !!(window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()); } catch(e){}
      var plan = document.getElementById("plan");
      if (!zo && !(plan && plan.getClientRects().length)){ pill893(null); cur893 = []; lastSig = "__init__"; return; }
      var spots = scan();
      var dis = dismissed();
      var show = spots.filter(function(s){ return s.coinc || dis.indexOf(s.k) < 0; });   /* 重なりは見積が二重になるので消せない */
      cur893 = show;
      mark893(show);
      var sig = show.map(function(s){ return s.k; }).join("|");
      if (sig === lastSig && (!show.length || document.getElementById("w893pill"))) return;
      lastSig = sig;
      pill893(show);
    } catch(e){}
  }
  function wrapDraw(){
    if (typeof drawPlan !== "function" || drawPlan.__w889) return;
    var dp0 = drawPlan;
    var dpw = function(){ var r = dp0.apply(this, arguments); try { setTimeout(render, 30); } catch(e){} return r; };
    dpw.__w889 = true;
    try { drawPlan = dpw; } catch(e){}
  }
  function arm(){ wrapMove("movePart"); wrapMove("movePart476"); wrapGap(); wrapDraw(); }
  arm();
  setInterval(function(){ arm(); render(); }, 1000);
  setTimeout(render, 1200);
  /* 今持っている道具を色で点滅させる（翔伍の色ルール 2026-12-03：描く＝緑、消す＝赤。ゴールドは床と同化して見えにくいので使わない） */
  var pulsePhase = false;
  function toolCols(b){
    var id = b.id || "", tx = (b.textContent || "");
    if (id === "k2Era" || /消/.test(tx)) return pulsePhase ? ["#D32F2F", "rgba(211,47,47,.55)"] : ["#EF5350", "rgba(211,47,47,.55)"];
    return pulsePhase ? ["#1F9D63", "rgba(31,157,99,.55)"] : ["#3ECF8A", "rgba(31,157,99,.55)"];
  }
  setInterval(function(){
    try {
      pulsePhase = !pulsePhase;
      var sel = "#kakuRow>button[aria-pressed='true'],#planBar button[aria-pressed='true']";
      document.querySelectorAll(sel).forEach(function(b){
        var cc = toolCols(b), col = cc[0];
        b.setAttribute("data-t890", "1");
        b.style.setProperty("outline", "3px solid " + col, "important");
        b.style.setProperty("outline-offset", "2px", "important");
        b.style.setProperty("box-shadow", "0 0 0 3px " + col + ",0 0 14px 3px " + cc[1], "important");
      });
      document.querySelectorAll("#kakuRow>button[data-t890],#planBar button[data-t890]").forEach(function(b){
        if (b.getAttribute("aria-pressed") !== "true"){
          b.style.removeProperty("outline"); b.style.removeProperty("outline-offset"); b.style.removeProperty("box-shadow");
          b.removeAttribute("data-t890");
        }
      });
    } catch(e){}
  }, 900);
  window.W889 = { render: render, scan: scan };
})();
