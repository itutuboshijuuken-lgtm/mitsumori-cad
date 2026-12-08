// @block sj987
/* ===== CAD-987：窓の柱を227.5にずらして、筋交いが要る所に取れなくなる時（翔伍 12/07 決定・12/08 依頼） =====
   ・「筋交いが要る所」＝アプリの壁量計算（必要壁量・四分割法）で足りなくなる時（翔伍 12/07「ちゃんとそれで通るならいい」）
   ・ずらした時だけ足りなくなるなら、窓を選んだ帯に赤い字で「できない理由」を出し続ける（見積の前のチェックにも出す）
   ・置ける手がある時は、説明と値段（見積の合計の差）を出して「そこまでしても置くか」を聞く：
       ① 柱を455の割り付けのままにして、窓の上の桁を太くする（柱の間が広くなる＝見積の「桁を太くする分」CAD-490 が付く）
       ② 窓の横の狭い壁を構造用合板の耐力壁にする（455・682.5 の柱の間でも面材なら入る）
       ③ 別の壁に筋交いを足す＝自動で入れられる所にはもう入っているので、これは出さない（出せる時は計算が通っている）
   保存する物：窓ごとの g987（①を選んだ窓）と、耐力壁の手直し S.braces406（②） */
(function(){
  "use strict";
  if (window.SJ987) return;
  var CK = null, NM = {x: "横（東西）の向きの壁", y: "縦（南北）の向きの壁"};
  function two(){ try { return !!roof().two; } catch(e){ return false; } }
  function atFl(fl, fn){ return (two() && typeof withFloor416 === "function") ? withFloor416(fl, fn) : fn(); }
  function curFl(){ return two() ? (S.fi || 0) + 1 : 1; }
  function fails(WS){ var o = {}; if (!WS || WS.err || !WS.q) return o; ["x", "y"].forEach(function(d){ var Q = WS.q[d]; if ((Q && !Q.ok) || (WS.have && WS.need && WS.have[d] < WS.need[d] - 1e-6)) o[d] = 1; }); return o; }
  function key(){ try { return JSON.stringify([S.mode, S.tr, S.suji, S.fi, S.roof, S.floors, S.edges, S.sashes, S.parts2D, S.braces406, S.braces406f2, S.colPe, S.colPi, S.modul]); } catch(e){ return String(Math.random()); } }
  /* 階 fl の今の状態：ずらした窓のせいで足りない向き（dirs）と、その窓（bad） */
  function state1(fl){
    if (typeof S === "undefined" || S.mode !== "zo" || !(S.tr === "suji" || S.tr === "menzai") || typeof wallSegs406 !== "function") return null;
    var sh = atFl(fl, function(){ return (framePos().sh987 || []).slice(); }); if (!sh.length) return null;
    var W1 = wallSegs406(fl), f1 = fails(W1); if (!f1.x && !f1.y) return null;
    var W0; S.__no987 = 1; try { W0 = wallSegs406(fl); } finally { delete S.__no987; }
    var f0 = fails(W0), dirs = ["x", "y"].filter(function(d){ return f1[d] && !f0[d]; }); if (!dirs.length) return null;
    var cand = sh.filter(function(q){ return dirs.indexOf(q.hx ? "x" : "y") >= 0; }); if (!cand.length) return null;
    /* どの窓のせいか：その窓だけ455に戻すと、足りない向きの壁が増える（帯の充足率が上がる）窓 */
    var sc = function(W, d){ var Q = W && W.q && W.q[d]; return ((W && W.have) ? W.have[d] : 0) + (Q ? Math.min(Q.r0, Q.r1) * 1e4 : 0); };
    var bad = cand.filter(function(q){ var sa = atFl(fl, function(){ return (S.sashes || [])[q.si]; }); if (!sa) return false; var W; sa.g987 = true; try { W = wallSegs406(fl); } finally { delete sa.g987; }
      return dirs.some(function(d){ return sc(W, d) > sc(W1, d) + 1e-6; }); });
    if (!bad.length) bad = cand;
    return {fl: fl, dirs: dirs, bad: bad, W1: W1};
  }
  function state(fl){ var k = key() + "|" + fl; if (CK && CK.k === k) return CK.v; var v = null; try { v = state1(fl); } catch(e){ v = null; } CK = {k: k, v: v}; return v; }
  function mitsu(){ try { var C = calc(); return C && isFinite(C.mitsu) ? Math.round(C.mitsu) : null; } catch(e){ return null; } }
  function yen(v){ return v == null ? "見積の差 —" : "見積 " + (v >= 0 ? "+" : "−") + "¥" + Math.abs(Math.round(v)).toLocaleString() + (v < 0 ? "（今より安い）" : ""); }
  function f0(v){ return Math.round(v).toLocaleString(); }
  /* ② に使う壁：窓の両脇の柱から外へ、狭くて筋交いの入らない区間（600以上なら面材が入る） */
  function sideSegs(st, q){
    var near = function(P, Q){ return Math.hypot(P.x - Q[0], P.y - Q[1]) < 3; };
    return ((st.W1 && st.W1.segs) || []).filter(function(sg){ return sg.solid && !sg.bok && sg.L >= 600 && sg.kind === "none" && (q.pa && q.pb) && (near(sg.A, q.pa) || near(sg.B, q.pa) || near(sg.A, q.pb) || near(sg.B, q.pb)); });
  }
  /* 手を試す：fn で直して、通るか・見積の差。終わったら元に戻す */
  function trial(fl, apply, undo, base){
    var ok = false, d = null; apply(); CK = null;
    try { ok = !state1(fl); d = mitsu(); } catch(e){} finally { undo(); CK = null; }
    return {ok: ok, d: (d != null && base != null) ? d - base : null};
  }
  function opts(si){
    var fl = curFl(), st = state(fl); if (!st) return null;
    var q = st.bad.filter(function(b){ return b.si === si; })[0]; if (!q) return null;
    var base = mitsu(), out = {st: st, q: q, list: []}, all = st.bad.map(function(b){ return S.sashes[b.si]; }).filter(Boolean), more = all.length > 1 ? "（ほかの窓" + (all.length - 1) + "か所も）" : "";
    var A = trial(fl, function(){ all.forEach(function(sa){ sa.g987 = true; }); }, function(){ all.forEach(function(sa){ delete sa.g987; }); }, base);
    if (A.ok) out.list.push({k: "g455", sis: st.bad.map(function(b){ return b.si; }), t: "柱を455に戻して、桁を太くする" + more, d: A.d,
      why: "窓の柱の間 " + f0(q.bay[1] - q.bay[0]) + "→" + f0(q.grid[1] - q.grid[0]) + "。窓の横に筋交いが入る。1,820を超える所は上の桁を太く、窓の横のすき間は埋め材で"});
    var ss = []; st.bad.forEach(function(b){ sideSegs(st, b).forEach(function(sg){ if (ss.indexOf(sg) < 0) ss.push(sg); }); });
    if (ss.length){ var ovK = fl === 2 ? "braces406f2" : "braces406", had = S[ovK] ? JSON.parse(JSON.stringify(S[ovK])) : undefined;
      var B = trial(fl, function(){ S[ovK] = S[ovK] || {}; ss.forEach(function(sg){ S[ovK][sg.id] = "menzai"; }); }, function(){ if (had === undefined) delete S[ovK]; else S[ovK] = had; }, base);
      if (B.ok) out.list.push({k: "menzai", t: "窓の横の狭い壁を構造用合板にする", d: B.d, ids: ss.map(function(sg){ return sg.id; }), ovK: ovK,
        why: "柱の間 " + ss.map(function(sg){ return f0(sg.L); }).join("・") + " は筋交いが入らないが、面材なら600以上で耐力壁になる。柱は227.5のまま"}); }
    return out;
  }
  function reason(st, q){
    return "ここでは筋交いが取れません：柱を227.5ずらすと窓の横の柱の間が910より狭くなり、" + st.dirs.map(function(d){ return NM[d]; }).join("・") + "の耐力壁が足りません（壁量計算・四分割法）";
  }
  function after(si, msg){
    try { save(); } catch(e){}
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    try { window.dispatchEvent(new CustomEvent("mado-change", {detail: {src: "app", ops: null}})); } catch(e){}
    try { if (window.RITTAI && RITTAI.isOpen && RITTAI.isOpen()) RITTAI.sync(); } catch(e){}
    try { toast(msg); } catch(e){}
    setTimeout(function(){ try { if (window.KAKU3 && KAKU3.sash && S.sashes[si]) KAKU3.sash(si); } catch(e){} }, 0);
  }
  function use(si, o){
    try { pushUndo(); } catch(e){}
    var sa = S.sashes[si]; if (!sa) return;
    if (o.k === "g455") (o.sis || [si]).forEach(function(j){ if (S.sashes[j]) S.sashes[j].g987 = true; });
    else if (o.k === "menzai"){ S[o.ovK] = S[o.ovK] || {}; o.ids.forEach(function(id){ S[o.ovK][id] = "menzai"; }); }
    CK = null; after(si, o.k === "g455" ? "柱を455の割り付けに戻して、桁を太くしました（戻すで戻せます）" : "窓の横の壁を構造用合板の耐力壁にしました（戻すで戻せます）");
  }
  /* 窓を選んだ帯（KAKU の openSash）に出す。重い計算は帯を出した後に */
  function bar(sa, host, before){
    var si = (S.sashes || []).indexOf(sa); if (si < 0 || !host) return;
    var box = document.createElement("div"); box.style.cssText = "flex:1 1 100%;display:none"; host.insertBefore(box, before || null);
    setTimeout(function(){
      if (!box.isConnected) return; var st = state(curFl()); if (!st || !st.bad.some(function(b){ return b.si === si; })) return;
      var q = st.bad.filter(function(b){ return b.si === si; })[0], o = null; try { o = opts(si); } catch(e){ o = null; }
      var E = function(t){ return String(t).replace(/[<&]/g, ""); }, h = "<div style='font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px'>⚠ " + E(reason(st, q)) + "</div>";
      if (o && o.list.length) h += "<div style='font-size:12.5px;line-height:1.45;margin-top:4px;font-weight:700'>そこまでしても、ここに置きますか？（置かない時は窓を動かす）</div>";
      else h += "<div style='font-size:12.5px;line-height:1.45;margin-top:4px;color:#B91C1C;font-weight:700'>置けません：窓を動かすか、小さくしてください</div>";
      box.innerHTML = h; box.style.display = "block";
      (o ? o.list : []).forEach(function(it){
        var b = document.createElement("button"); b.type = "button"; b.style.cssText = "display:block;width:100%;margin-top:5px;min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-size:13.5px;font-weight:800;color:#18202A;text-align:left";
        b.innerHTML = E(it.t) + "　<span style='color:#B45309'>" + yen(it.d) + "</span><br><small style='font-weight:600;color:#4B5563'>" + E(it.why) + "</small>";
        b.onclick = function(){ use(si, it); }; box.appendChild(b); });
    }, 40);
  }
  /* 見積の前のチェック（赤）：直すまで出し続ける */
  function chk(){
    var out = []; try { [1, 2].forEach(function(fl){ if (fl === 2 && !two()) return; var st = state(fl); if (!st) return;
      var sas = atFl(fl, function(){ return (S.sashes || []).slice(); });
      st.bad.forEach(function(q){ var sa = sas[q.si], nm = sa ? (sa.cat || "窓") + (sa.w ? " " + Math.round(sa.w) : "") : "窓";
        out.push({lv: 2, t: (two() ? fl + "階の" : "") + "「" + nm + "」：" + reason(st, q) + "。窓を押すと、置くための手（値段つき）が出ます"}); }); }); } catch(e){}
    return out;
  }
  try { var prev = HB.__kozoChk480; HB.__kozoChk480 = function(){ var o = []; try { o = prev ? (prev() || []) : []; } catch(e){ o = []; } try { chk().forEach(function(x){ o.push(x); }); } catch(e){} return o; }; } catch(e){}
  window.SJ987 = {state: state, opts: opts, bar: bar, chk: chk, use: use, v: 987};
})();
