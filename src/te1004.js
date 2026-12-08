// @block te1004
/* CAD-1005（翔伍 12/08 決定・A の2〜4段目）：単価を埋めやすくする
   ① 手間は「大工さん1日の手間」（大工 1人工）を1つ入れるだけ。各手間は人工と言わず、押して選ぶ：
      1日で何m（幅木・回り縁・見切り・框）／1日で何か所（窓枠・建具の枠・点検口・内窓）／1日で何枚（耐力面材）／
      1か所に何日（階段）・1軒で延べ何日（大工手間の基本）。［ほか］で手入力。割り算はアプリ。押さなければ今の目安のまま
      記録：PR.d1004[鍵] ＝ 人工（単価表の単位あたり）。値段＝大工さん1日の手間 × 人工（＋材料分）。1日の手間を変えると全部ついてくる
   ② 単価表は今までの現場で使った物だけ出す（PR.used1004。見積を出すたびに覚える）。［全部見る］は下。さがす時は全部から
   ③ 木材：今の立米単価で値段の無い木材を埋める（仮のまま・「確かめた」で自分の単価）。立米単価は1本の値段からも入れられる
   ※ この部材は src/te1004.js が元。index.html は tools/build.py でつないだ物 */
(function(){
  "use strict";
  if (window.TE1004) return;
  /* ---------- ① 手間の聞き方 ---------- */
  var Q = {
    habakiWork:  { q: "m",  ch: [30, 40, 50, 60] },
    mikiriWork:  { q: "m",  ch: [20, 30, 40, 50], per: 1.8 },          /* 1本＝1.8m */
    mawari:      { q: "m",  ch: [30, 40, 50, 60], mat: 400 },          /* 材工：材料分 400円/m は今のまま */
    kamachiWork: { q: "m",  ch: [3, 4, 5, 6] },
    genHabaWork: { q: "m",  ch: [3, 4, 5, 6] },
    dodaiNk:     { q: "m",  ch: [1, 1.5, 2, 3] },
    madoWaku:    { q: "ka", ch: [2, 3, 4, 5] },
    umWork:      { q: "ka", ch: [2, 3, 4, 5] },
    tfrDoor:     { q: "ka", ch: [1, 2, 3, 4], mat: 2500 },
    tfrDoorC:    { q: "ka", ch: [1, 2, 3, 4], mat: 2500 },
    tfrCloset:   { q: "ka", ch: [1, 2, 3, 4], mat: 5500 },
    tfrClosetC:  { q: "ka", ch: [1, 2, 3, 4], mat: 5500 },
    tenkenC:     { q: "ka", ch: [3, 4, 5, 6], mat: 2000 },
    tenkenF:     { q: "ka", ch: [2, 3, 4, 5], mat: 19700 },
    yukaten:     { q: "ka", ch: [2, 3, 4, 5], mat: 21700 },
    mensaiTe:    { q: "mai", ch: [15, 20, 25, 30], per: 1.8 },          /* 円/坪。1坪に約1.8枚。この家の行は面材の枚数から */
    kdDanS:      { q: "day", ch: [0.5, 1, 1.5, 2], dan: 15, qt: "階段1か所に何日？" },
    kdDanM:      { q: "day", ch: [1, 1.5, 2, 3], dan: 15, qt: "階段1か所に何日？" },
    hashiraNk:   { q: "day", ch: [1, 1.5, 2, 3], qt: "柱1本に何日？" },
    daikuTsubo:  { q: "ken", ch: [40, 50, 60, 70], tsubo: 30 },
    kizami:      { q: "tsubo", ch: [1, 1.5, 2, 2.5] },
    ninkuT:      { q: "tsubo", ch: [3, 4, 5, 6] },
    ninkuR:      { q: "tsubo", ch: [1.5, 2, 2.5, 3] }
  };
  function W(k){ return (typeof WORK !== "undefined" ? WORK : []).filter(function(x){ return x[0] === k; })[0]; }
  function isNin(k){ var w = W(k); return !!(w && /^人工/.test(String(w[2]))); }
  function day(){ try { var p = +PR.work.ninku || 0; if (p > 0) return p; var w = W("ninku"); return w ? +w[4] : 25000; } catch(e){ return 25000; } }
  function per(k, ctx){ var o = Q[k]; return o.q === "ken" ? (ctx && ctx.tsubo > 0 ? ctx.tsubo : o.tsubo) : o.q === "day" ? (o.dan || 1) : (o.per || 1); }
  /* 答え（1日で何m・1か所に何日など）→ 人工（単価表の単位あたり） */
  function rOf(k, v, ctx){ var o = Q[k]; if (!(v > 0)) return 0;
    if (o.q === "m" || o.q === "ka" || o.q === "mai") return per(k, ctx) / v;
    if (o.q === "day") return v / per(k, ctx);
    if (o.q === "ken") return v / per(k, ctx);
    return v; }
  function vOf(k, r, ctx){ var o = Q[k]; if (!(r > 0)) return 0;
    if (o.q === "m" || o.q === "ka" || o.q === "mai") return per(k, ctx) / r;
    if (o.q === "day" || o.q === "ken") return r * per(k, ctx);
    return r; }
  function r10(x){ return Math.round(x / 10) * 10; }
  function price(k){ var r = PR.d1004 && +PR.d1004[k]; if (!(r > 0) || !Q[k]) return 0; return isNin(k) ? r : r10(day() * r + (Q[k].mat || 0)); }
  /* 今の値段（自分の単価か目安）→ 人工 */
  function rNow(k){ var p = 0; try { p = workP(k).p; } catch(e){} if (isNin(k)) return p; var m = Q[k].mat || 0; return p > m ? (p - m) / day() : 0; }
  function nice(v){ return v >= 10 ? Math.round(v) : Math.round(v * 2) / 2; }
  function dTxt(v){ if (v === 0.5) return "半日"; var f = Math.floor(v), h = Math.abs(v - f - 0.5) < 1e-6; if (h) return (f ? f + "日" : "") + "半"; return (Math.round(v * 10) / 10) + "日"; }
  function vTxt(k, v){ var q = Q[k].q; return q === "m" ? (Math.round(v * 10) / 10) + "m" : q === "ka" ? (Math.round(v * 10) / 10) + "か所" : q === "mai" ? (Math.round(v * 10) / 10) + "枚" : dTxt(v); }
  function qTxt(k, ctx){ var o = Q[k];
    if (o.qt) return o.qt + "（大工さん1人）";
    if (o.q === "m") return "大工さん1人で、1日に何m？";
    if (o.q === "ka") return "大工さん1人で、1日に何か所？";
    if (o.q === "mai") return "大工さん1人で、1日に何枚？";
    if (o.q === "ken") return (ctx && ctx.tsubo > 0 ? "この家（延床" + (Math.round(ctx.tsubo * 10) / 10) + "坪）" : "延床30坪の家") + "1軒、大工さん1人なら延べ何日？";
    return "1坪に何日？（大工さん1人）"; }
  function fm(n){ try { return fmt(Math.round(n)); } catch(e){ return String(Math.round(n)); } }
  function unitOf(k){ var w = W(k); return w ? String(w[2]).replace(/^円\//, "") : ""; }
  function howTxt(k){   /* 単価表の行の下に出す短い字（例：1日 50m → 500円/m） */
    var r = PR.d1004 && +PR.d1004[k], set = r > 0; if (!set) r = rNow(k); if (!(r > 0)) return "";
    var v = vOf(k, r), s = (set ? "" : "今の目安 ") + (Q[k].q === "m" || Q[k].q === "ka" || Q[k].q === "mai" ? "1日 " : Q[k].q === "ken" ? "30坪で " : Q[k].q === "tsubo" ? "1坪 " : "1か所 ") + vTxt(k, set ? v : nice(v));
    return s; }
  function set1(k, r){ PR.d1004 = PR.d1004 || {}; PR.myw = PR.myw || {};
    if (r > 0){ PR.d1004[k] = r; PR.work[k] = isNin(k) ? r : price(k); PR.myw[k] = 1; }
    else { delete PR.d1004[k]; delete PR.work[k]; delete PR.myw[k]; }
    try { saveP(); } catch(e){} }
  function ask(k, after, ctx){
    var o = Q[k], w = W(k); if (!o || !w){ return false; }
    var done = function(){ try { var md = document.getElementById("modal"); if (md) md.hidden = true; } catch(e){} try { if (typeof drawPrice === "function" && document.getElementById("workList")) drawPrice(); } catch(e){} if (after) try { after(); } catch(e){} };
    var rS = PR.d1004 && +PR.d1004[k], rN = rS > 0 ? rS : rNow(k), vN = vOf(k, rN, ctx), vSet = rS > 0 ? vOf(k, rS, ctx) : 0;
    var ch = o.ch.slice(); if (o.q === "ken" && ctx && ctx.tsubo > 0 && vN > 0){ var b = Math.round(vN / 5) * 5; ch = [b - 10, b - 5, b, b + 10].filter(function(x){ return x > 0; }); }
    var B = "min-height:52px;border-radius:11px;border:1.5px solid #c9d3df;background:#fff;font:inherit;font-size:16px;font-weight:800;color:#18202a";
    css(); var h = '<h3 style="margin:0 0 6px">' + esc(w[1]) + "</h3>"
      + '<div style="font-size:16px;font-weight:800;margin:4px 0 10px">' + esc(qTxt(k, ctx)) + "</div>"
      + '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">'
      + ch.map(function(v){ var on = vSet > 0 && Math.abs(vSet - v) < 1e-6; return '<button type="button" class="c1004" aria-pressed="' + on + '" data-v1004="' + v + '" style="' + B + '">' + esc(vTxt(k, v)) + "</button>"; }).join("")
      + '<button type="button" data-v1004="x" style="' + B + ';color:#2563b0">ほか</button></div>'
      + '<p style="font-size:12.5px;color:#6b7280;margin:10px 2px 0;line-height:1.5">' + (vN > 0 ? (rS > 0 ? "今：" : "今の目安：") + esc(vTxt(k, rS > 0 ? vN : nice(vN))) + "（" + (isNin(k) ? "" : fm(workP(k).p) + "円/" + esc(unitOf(k)) + "・") + "大工さん1日 " + fm(day()) + "円から）" : "") + "</p>"
      + '<div class="row" style="margin-top:10px">' + (rS > 0 ? '<button class="btn sub" type="button" data-v1004="0">目安に戻す</button>' : "") + '<button class="btn sub" type="button" data-v1004="c">やめる</button></div>';
    $("mbox").innerHTML = h; $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-v1004]").forEach(function(bt){ bt.onclick = function(){
      var a = bt.getAttribute("data-v1004");
      if (a === "c"){ done(); return; }
      if (a === "0"){ set1(k, 0); done(); return; }
      if (a === "x"){ $("modal").hidden = true;
        openPad({ title: w[1], sub: qTxt(k, ctx), unit: o.q === "m" ? "m" : o.q === "ka" ? "か所" : o.q === "mai" ? "枚" : "日", value: vSet > 0 ? Math.round(vSet * 10) / 10 : "", done: function(v){ if (v > 0) set1(k, rOf(k, +v, ctx)); setTimeout(done, 0); } });
        return; }
      set1(k, rOf(k, +a, ctx)); done();
    }; });
    return true;
  }
  /* 見積の行（この家の数で割る物）：耐力面材の枚数・階段のか所 */
  function rows(C){
    if (!C || !C.rows) return; var ch = false, d = PR.d1004 || {}, np = day();
    if (+d.mensaiTe > 0){ var cnt = 0; C.rows.forEach(function(r){ if (!r.grp && r.fix && r.fix.kind === "sheet" && /耐力面材/.test(r.name || "")){ var m = String(r.qty || "").match(/(\d+)\s*枚/); if (m) cnt += +m[1]; } });
      C.rows.forEach(function(r){ if (r.grp || !r.fix || r.fix.key !== "mensaiTe" || !(cnt > 0)) return; var v = vOf("mensaiTe", d.mensaiTe), dd = cnt / v; r.cost = np * dd; r.avg = false; r.miss = false; r.spec = "面材 " + cnt + "枚 ÷ 1日" + (Math.round(v * 10) / 10) + "枚 ＝ " + (Math.round(dd * 10) / 10) + "日 × " + fm(np) + "円"; ch = true; }); }
    ["kdDanS", "kdDanM"].forEach(function(k){ if (!(+d[k] > 0)) return; C.rows.forEach(function(r){ if (r.grp || !r.fix || r.fix.key !== k) return; var m = String(r.spec || "").match(/^(\d+)か所/), c = m ? +m[1] : 1, v = vOf(k, d[k]); r.cost = np * v * c; r.avg = false; r.miss = false; r.spec = c + "か所 × " + dTxt(v) + " × " + fm(np) + "円"; ch = true; }); });
    if (ch) C.genka = C.rows.reduce(function(a, r){ return a + (r.grp ? 0 : (r.cost || 0)); }, 0);
    /* ② 使った物を覚える（手間の鍵） */
    try { var Uw = REC ? REC.w : null; if (Uw) C.rows.forEach(function(r){ var f = r.fix; if (r.grp || !f) return; if (f.kind === "work" && f.key) Uw[f.key] = 1; else if (f.kind === "daikuBase391"){ Uw.daikuTsubo = 1; Uw.ninku = 1; } else if (f.kind === "ninku"){ Uw.ninku = 1; Uw.ninkuT = 1; } else if (f.kind === "kotsu") Uw.ninku = 1; }); } catch(e){}
  }
  /* ---------- ② 使った物を覚える ---------- */
  var REC = null, MISS = {};   /* REC：見積を計算している間だけ。MISS：値段の無い木材（③） */
  function recWrap(name, fn){
    var f0 = window[name]; if (typeof f0 !== "function") return;
    window[name] = function(){ var res = f0.apply(this, arguments); try { if (REC) fn(arguments, res); } catch(e){} return res; };
    try { if (name === "lumberPrice") lumberPrice = window[name]; else if (name === "sheetPrice") sheetPrice = window[name]; else if (name === "simplePrice") simplePrice = window[name]; } catch(e){}
  }
  recWrap("lumberPrice", function(a, res){ var t = Math.min(+a[1], +a[2]), w = Math.max(+a[1], +a[2]); REC.l[a[0] + "|" + t + "|" + w] = 1; if (res && res.avg) REC.m[a[0] + "|" + t + "|" + w + "|" + Math.round(+a[3] || 0)] = 1; });
  recWrap("sheetPrice", function(a){ REC.s[a[0] + "|" + (+a[1])] = 1; });
  recWrap("simplePrice", function(a){ REC.c[a[0]] = 1; });
  function U(){ var u = PR.used1004 = (PR.used1004 && typeof PR.used1004 === "object") ? PR.used1004 : {}; ["w", "l", "s", "c"].forEach(function(x){ u[x] = u[x] || {}; }); return u; }
  (function(){
    var c0 = window.calc; if (typeof c0 !== "function") return;
    window.calc = function(){
      if (REC) return c0.apply(this, arguments);
      REC = { w: {}, l: {}, s: {}, c: {}, m: {} }; var R;
      try { R = c0.apply(this, arguments); }
      finally { var rc = REC; REC = null;
        try { if (R && R.rows && R.rows.length > 3){ MISS = rc.m; var u = U(), nw = 0; ["w", "l", "s", "c"].forEach(function(x){ Object.keys(rc[x]).forEach(function(k){ if (!u[x][k]){ u[x][k] = 1; nw++; } }); }); if (nw){ try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){} } } } catch(e){}
      }
      return R;
    };
    try { calc = window.calc; } catch(e){}
  })();
  function usedItem(it){
    var u = U(); if (it.my || it.fill1004) return true;
    if (it.cat === "木材" || it.cat === "集成材" || (it.sp && +it.t > 0 && +it.w > 0)){ var t = Math.min(+it.t || 0, +it.w || 0), w = Math.max(+it.t || 0, +it.w || 0), sp = normSp(it.sp);
      return Object.keys(u.l).some(function(k){ var a = k.split("|"); return a[0] === sp && Math.abs(+a[1] - t) < 3 && Math.abs(+a[2] - w) < 3; }); }
    if (Object.keys(u.s).some(function(k){ var a = k.split("|"); return a[0] === it.cat && Math.abs(+a[1] - (+it.t || 0)) < 0.6; })) return true;
    return !!u.c[it.cat];
  }
  function usedCount(){ var u = U(); return Object.keys(u.w).length + Object.keys(u.l).length + Object.keys(u.s).length + Object.keys(u.c).length; }
  /* ---------- ③ 木材：値段の無い木材を立米単価で埋める ---------- */
  function m3For(sp, t, w){   /* 同じ樹種の立米単価（同じ区分→小割→ほか）。米松の梁（平角）は米松の小割（翔伍 12/08 了承・高めに出る） */
    var M = PR.m3 || {}, it = { sp: sp, g: "KD", t: t, w: w }, k = key873(it);
    if (M[k] && !beam881(t, w)) return { v: M[k], k: k };
    var ks = Object.keys(M).filter(function(x){ return x.split("|")[0] === normSp(sp) && M[x] > 0; }); if (!ks.length) return null;
    var reg = k.split("|")[2], pick = ks.filter(function(x){ return x.split("|")[2] === reg; })[0] || ks.filter(function(x){ return x.split("|")[2] === "小割"; })[0] || ks[0];
    return { v: M[pick], k: pick };
  }
  function missList(){
    var out = [], seen = {};
    Object.keys(MISS || {}).forEach(function(key){ var a = key.split("|"), sp = a[0], t = +a[1], w = +a[2], L = +a[3]; if (!(t > 0 && w > 0 && L > 0)) return;
      var nk = sp + "|" + t + "|" + w + "|" + L; if (seen[nk]) return; seen[nk] = 1;
      var own = PR.items.some(function(it){ return woodOk873(it) && !it.kari && normSp(it.sp) === sp && secEq(it, t, w) && Math.abs((+it.len || 0) - L) < 60; }); if (own) return;
      var m = m3For(sp, t, w); if (!m) return; out.push({ sp: sp, t: t, w: w, len: L, m3: m.v, k: m.k }); });
    return out;
  }
  function fillM3(){
    var L = missList(), n = 0;
    L.forEach(function(x){
      var nv = { name: x.sp + " " + (x.t === x.w ? x.t + "角" : x.t + "×" + x.w) + " " + (x.len / 1000) + "m（立米から）", cat: "木材", sp: x.sp, g: "KD", t: x.t, w: x.w, len: x.len, unit: "本", qty: 1, m3: x.m3, kari: true, fill1004: 1, src: label873(x.k) + " の立米単価から（仮）" };
      nv.price = m3price873(nv); if (!(nv.price > 0)) return;
      var ex = PR.items.filter(function(it){ return woodOk873(it) && it.kari && normSp(it.sp) === x.sp && secEq(it, x.t, x.w) && Math.abs((+it.len || 0) - x.len) < 60; })[0];
      if (ex) Object.assign(ex, { m3: nv.m3, price: nv.price, fill1004: 1, src: nv.src, g: ex.g || "KD" }); else PR.items.push(nv); n++; });
    try { saveP(); } catch(e){} return n;
  }
  function m3Pad(k){   /* 立米単価：立米で入れる／1本の値段で入れる */
    var its = PR.items.map(function(it, i){ return [it, i]; }).filter(function(x){ return woodOk873(x[0]) && key873(x[0]) === k; });
    var h = '<h3 style="margin:0 0 4px">' + esc(label873(k)) + "</h3>"
      + '<div class="f1004"><label style="font-weight:800">立米単価</label><div style="display:flex;gap:6px;align-items:center"><input id="m3v1004" inputmode="decimal" value="' + (PR.m3 && PR.m3[k] ? PR.m3[k] : "") + '" style="flex:1;min-height:46px;font-size:17px"><span>円/㎥</span></div></div>'
      + '<div style="margin-top:12px;font-weight:800">1本の値段から（材木屋の見積）</div>'
      + '<select id="m3i1004" style="width:100%;min-height:44px;font-size:15px;margin-top:4px">' + its.map(function(x){ return '<option value="' + x[1] + '">' + esc(x[0].name) + "</option>"; }).join("") + "</select>"
      + '<div style="display:flex;gap:6px;align-items:center;margin-top:6px"><input id="m3p1004" inputmode="decimal" placeholder="1本の値段" style="flex:1;min-height:46px;font-size:17px"><span>円/本</span></div>'
      + '<p id="m3c1004" style="font-size:12.5px;color:#6b7280;margin:6px 2px 0"></p>'
      + '<div class="row"><button class="btn sub" type="button" id="m3n1004">やめる</button><button class="btn pri" type="button" id="m3o1004">決める</button></div>';
    $("mbox").innerHTML = h; $("modal").hidden = false;
    var g = function(id){ return document.getElementById(id); };
    var live = function(){ var it = PR.items[+g("m3i1004").value], p = +g("m3p1004").value; if (it && p > 0){ var z = zai4_873(it); if (z > 0){ var m = Math.round(p / z * 10000 / 100) * 100; g("m3v1004").value = m; g("m3c1004").textContent = fm(p) + "円 ÷ 材積 " + (z / 10000).toFixed(4) + "㎥ ＝ 約" + fm(m) + "円/㎥"; } } else g("m3c1004").textContent = ""; };
    g("m3p1004").oninput = live; g("m3i1004").onchange = live;
    g("m3n1004").onclick = function(){ $("modal").hidden = true; };
    g("m3o1004").onclick = function(){ var v = +g("m3v1004").value; if (!(v > 0)){ $("modal").hidden = true; return; }
      var n = m3Group873(k, Math.round(v)), it = PR.items[+g("m3i1004").value], p = +g("m3p1004").value;
      if (it && p > 0){ it.price = Math.round(p); it.my = 1; delete it.kari; delete it.fill1004; }
      try { saveP(); } catch(e){} $("modal").hidden = true; try { drawPrice(); } catch(e){} try { toast(n + "種類の材の値段を計算し直しました"); } catch(e){} };
  }
  /* ---------- 単価表の画面（drawPrice のあと） ---------- */
  var ALL = false;
  function css(){ if (document.getElementById("te1004css")) return; var st = document.createElement("style"); st.id = "te1004css";
    st.textContent = "#workList .set small.how1004,#priceList .prow small.how1004{display:block;color:#2563b0;font-weight:800}"
      + "body:not(.all1004):not(.q1004) .u1004{display:none!important}"
      + "#workList .day1004{display:flex;align-items:center;gap:8px;padding:12px;margin:0 0 8px;border:2px solid #1f2937;border-radius:12px;background:#fff}"
      + "#workList .day1004 span{flex:1;font-weight:900;font-size:15.5px;line-height:1.35}#workList .day1004 span small{display:block;font-size:12px;font-weight:600;color:#6b7280}"
      + "#workList .day1004 b{font-size:18px;font-weight:900}"
      + ".all1004b{display:block;width:100%;min-height:46px;margin:10px 0 4px;border-radius:12px;border:1.5px dashed #9aa6b5;background:#fff;color:#2563b0;font:inherit;font-size:14px;font-weight:800}"
      + ".ck1004{display:inline-flex;align-items:center;gap:4px;margin-top:4px;padding:3px 8px;border-radius:8px;border:1.5px solid #c9d3df;background:#fff;font-size:12.5px;font-weight:800;color:#18202a}"
      + ".ask1004{border:1.5px solid #e8b04a;background:#fff8ea;border-radius:12px;padding:10px;margin:6px 0 8px;font-size:13.5px;line-height:1.5}.ask1004 .row{margin-top:8px}"
      + ".m3n1004{font-size:12px;color:#6b7280;margin:2px 2px 6px;line-height:1.5}"
      + "#mbox button.c1004[aria-pressed=true]{background:#1f2937!important;border-color:#1f2937!important;color:#fff!important}";
    document.head.appendChild(st); }
  var askOff = false;
  function after(){
    css(); var wl = document.getElementById("workList"), pl = document.getElementById("priceList"); if (!wl || !pl) return;
    var u = U(), filt = usedCount() > 0;
    /* 手間：大工さん1日の手間を上に。手間の行は「1日でどれだけ」を出す。使っていない行は隠す。同じ物（コンセント増設）は1行 */
    var top = null;
    wl.querySelectorAll("[data-wk]").forEach(function(b){ var k = b.dataset.wk;
      if (k === "fxOutlet"){ b.remove(); return; }
      if (k === "ninku"){ top = b; return; }
      if (Q[k]){ var s = b.querySelector("span"), t = howTxt(k); if (s && t){ var sm = document.createElement("small"); sm.className = "how1004"; sm.textContent = t; s.appendChild(sm); }
        b.onclick = function(e){ e.stopPropagation(); ask(k); }; }
      if (filt && !u.w[k] && !(PR.myw && PR.myw[k]) && !(PR.d1004 && PR.d1004[k])) b.classList.add("u1004");
    });
    if (top){ var d = document.createElement("button"); d.type = "button"; d.className = "day1004"; d.innerHTML = "<span>大工さん1日の手間<small>手間の行は「1日でどれだけ」を押して選ぶと、ここから割り算します</small></span><b>" + fm(day()) + "円</b>";
      d.onclick = function(){ openPad({ title: "大工さん1日の手間", sub: "大工さん1人・1日の原価", unit: "円/日", value: PR.work.ninku || "", done: function(v){ PR.work.ninku = v || 0; PR.myw = PR.myw || {}; if (v > 0) PR.myw.ninku = 1; Object.keys(PR.d1004 || {}).forEach(function(k){ if (Q[k] && !isNin(k)) PR.work[k] = price(k); }); try { saveP(); } catch(e){} try { drawPrice(); } catch(e){} } }); };
      top.replaceWith(d); wl.insertBefore(d, wl.firstChild); }
    /* 材料：使った物だけ（自分の値段・立米から埋めた物も出す） */
    if (filt) pl.querySelectorAll("[data-it]").forEach(function(b){ var it = PR.items[+b.dataset.it]; if (it && !usedItem(it)) b.classList.add("u1004"); });
    pl.querySelectorAll(".pgrp").forEach(function(g){ if (g.closest(".m3box873")) return; var n = g.nextElementSibling, any = false, all = true; while (n && !n.classList.contains("pgrp")){ if (n.matches && n.matches("[data-it]")){ any = true; if (!n.classList.contains("u1004")) all = false; } n = n.nextElementSibling; } if (any && all) g.classList.add("u1004"); });
    /* 立米から埋めた行：仮（立米から）□ 確かめた */
    pl.querySelectorAll("[data-it]").forEach(function(b){ var it = PR.items[+b.dataset.it]; if (!it || !it.fill1004) return; var s = b.querySelector("span"); if (!s) return;
      var k = s.querySelector(".kari"); if (k) k.textContent = "仮（立米から）";
      var c = document.createElement("span"); c.className = "ck1004"; c.setAttribute("role", "checkbox"); c.setAttribute("aria-checked", "false"); c.textContent = "□ 確かめた"; c.dataset.ck1004 = b.dataset.it; s.appendChild(c); });
    /* 立米単価の欄：いつもの説明・値段の無い木材を埋めるか・1本の値段からも */
    var bx = pl.querySelector(".m3box873");
    if (bx){
      if (!bx.querySelector(".m3n1004")){ var nt = document.createElement("p"); nt.className = "m3n1004"; nt.textContent = "立米単価は、樹種・太さの区分ごとに1つ。変えると同じ区分の材が全部変わります。分からない時は、1本の値段からでも入れられます。"; var g0 = bx.querySelector(".pgrp"); if (g0){ g0.textContent = "木材の立米単価"; g0.after(nt); } else bx.insertBefore(nt, bx.firstChild); }
      bx.querySelectorAll("[data-m3k]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); m3Pad(b.dataset.m3k); }; });
      var ml = missList();
      if (ml.length && !askOff){ var a = document.createElement("div"); a.className = "ask1004";
        a.innerHTML = "<b>今の立米単価で、値段の無い木材も埋めますか？</b>（" + ml.length + "種類）<br>埋めた物は「仮」のままです。確かめてチェックを入れた物だけ、自分の単価になります。<div class=\"row\"><button class=\"btn sub\" type=\"button\" data-a1004=\"0\">やめる</button><button class=\"btn pri\" type=\"button\" data-a1004=\"1\">埋める</button></div>";
        bx.insertBefore(a, bx.firstChild);
        a.querySelectorAll("[data-a1004]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); if (b.dataset.a1004 === "1"){ var n = fillM3(); try { toast(n + "種類の木材を立米単価で埋めました（仮）"); } catch(x){} } else askOff = true; try { drawPrice(); } catch(x){} }; });
      }
    }
    /* ［全部見る］ */
    [wl, pl].forEach(function(el){ var hid = el.querySelectorAll("[data-wk].u1004,[data-it].u1004").length, ex = el.querySelector(":scope > .all1004b"); if (ex) ex.remove(); if (!filt || !hid) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "all1004b"; b.textContent = ALL ? "使った物だけにする" : "全部見る（ほか " + hid + "件）";
      b.onclick = function(e){ e.stopPropagation(); ALL = !ALL; document.body.classList.toggle("all1004", ALL); after(); };
      var hint = el === wl ? el.querySelector(".hint") : null; if (hint) el.insertBefore(b, hint); else el.appendChild(b); });
    document.body.classList.toggle("all1004", ALL);
  }
  document.addEventListener("click", function(e){ var c = e.target && e.target.closest && e.target.closest("[data-ck1004]"); if (!c) return; e.stopPropagation(); e.preventDefault();
    var it = PR.items[+c.dataset.ck1004]; if (!it) return; delete it.kari; delete it.fill1004; it.my = 1; it.src = (it.src || "").replace(/（仮）$/, "") + "・確かめた";
    try { saveP(); } catch(x){} try { drawPrice(); } catch(x){} try { toast("「" + it.name + "」を自分の単価にしました"); } catch(x){} }, true);
  document.addEventListener("input", function(e){ if (e.target && e.target.classList && e.target.classList.contains("p807q")) document.body.classList.toggle("q1004", !!e.target.value.trim()); }, true);
  if (typeof drawPrice === "function"){ var _dp = drawPrice; drawPrice = function(){ var r = _dp.apply(this, arguments); try { after(); } catch(e){ try { console.warn("[CAD-1005]", e); } catch(x){} } return r; }; }
  /* コンセント増設は1行に（電気工事＝tConsent）。前に「材工」の方に自分の値段を入れていたら、そちらを使う */
  try { if (PR && PR.myw && PR.myw.fxOutlet && !PR.myw.tConsent && +PR.work.fxOutlet > 0){ PR.work.tConsent = +PR.work.fxOutlet; PR.myw.tConsent = 1; localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } } catch(e){}
  window.TE1004 = { v: 1, Q: Q, has: function(k){ return !!Q[k]; }, price: price, ask: ask, rows: rows, rOf: rOf, vOf: vOf, fillM3: fillM3, missList: missList, usedItem: usedItem, after: after };
})();
