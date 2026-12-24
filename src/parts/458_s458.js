
/* ---------- CAD-707：立体でも「触って候補」（2026-11-27 Claude/Opus）----------
   Fable の「触った場所を知らせる口」（RITTAI.touch・hit・mark・bar・button・watch）だけを使う。立体の中は1文字も触らない。
   ・立体の下のボタンの列に［置く］。押すと「置きたい壁・床・天井をタップ」（足あとのタップは今までどおり歩く）。
   ・壁／床／天井をタップ → 青い印＋帯に「その部屋でよく使う物3つ＋その他」（平面図と同じ候補の表 KOHO・同じ呼び方）。
   ・選ぶと平面図と同じ置き方（KAKU2.specPut＋placeAt）で置く＝見積・戻す・微調整も平面図と同じ。置いたら立体を描き直す。
   ・壁は、触った点を壁の芯に寄せ、触った面の側へ少しずらして置く（内と外・間仕切りの両面を取り違えない）。高さは平面図と同じ決まりの高さ。
   ・今は1階だけ（平面図と同じ）。保存キーは増やさない。 */
(function(){
  "use strict";
  if (window.TOUCH707 || !window.RITTAI || !RITTAI.touch) return;
  var on = false, last = null, band = null;
  var BTN = "flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#F3F7FC;font:inherit;font-size:13px;font-weight:800;color:var(--ai,#2563B0);overflow:hidden;white-space:nowrap;text-overflow:ellipsis";
  var GRY = "flex:0 0 auto;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:13px;font-weight:800;color:var(--ink,#18202A)";
  function say(t){ try { toast(t); } catch(e){} }
  function isRf(){ try { return typeof S !== "undefined" && S && S.mode === "rf"; } catch(e){ return false; } }
  function W(where){ return where === "wall" ? "壁" : where === "ceil" ? "天井" : "床"; }
  function mk(tag, css, txt){ var d = document.createElement(tag); if (css) d.style.cssText = css; if (txt != null) d.textContent = txt; return d; }
  function btn(row, label, css, fn){ var b = mk("button", css, label); b.type = "button"; b.onclick = fn; if (/background:#2563B0/.test(css || "")) b.setAttribute("aria-pressed", "true"); row.appendChild(b); return b; }   /* CAD-1151（翔伍 12/15「白だと気づかなかったから、ついてるときわかる様にしてほしい」）：選んでいる方（青）に印。白い画面の決まり（simple822）が青を白に塗り替えていた */
  function showBand(fill){
    band = mk("div", "display:flex;flex-direction:column;gap:6px;padding:8px;background:#fff;border-top:1px solid var(--line,#DCE3EB)"); band.id = "t707band";
    fill(band); RITTAI.bar(band);
  }
  function hint(){
    showBand(function(b){
      var r = mk("div", "display:flex;gap:6px;align-items:center");
      r.appendChild(mk("div", "flex:1 1 auto;font-size:13px;font-weight:700;color:var(--sub,#5B6673)", "置きたい壁・床・天井をタップ"));
      btn(r, "やめる", GRY, stop); b.appendChild(r);
    });
  }
  /* 平面図の点（mm）：壁は芯に寄せて、触った面の側へ 10mm */
  function ptOf(h){
    if (h.kind !== "wall") return [h.x, h.y];
    var m = null; try { m = MADO.read(); } catch(e){}
    var w = m && (m.walls || []).find(function(q){ return q.id === h.wall; });
    if (!w) return [h.x, h.y];
    var ux = w.ux, uy = w.uy, u = Math.max(0, Math.min(w.len, h.u)), cx = w.a[0] + ux * u, cy = w.a[1] + uy * u;
    var dx = h.x - cx, dy = h.y - cy, L = Math.hypot(dx, dy);
    return L > 1 ? [Math.round(cx + dx / L * 10), Math.round(cy + dy / L * 10)] : [Math.round(cx), Math.round(cy)];
  }
  function put(it, h){
    var K = window.KAKU2, r = null;
    if (!K || !K.state().usable){ say("置くのは、平面図から立体を開いた時だけです"); return { ok: false }; }
    var p = ptOf(h);
    try { K.off(); K.specPut(it[0], it[1], it[2]); r = K.placeAt(p[0], p[1]); } catch(e){ try { console.warn("CAD-707 置く", e); } catch(x){} }
    try { K.off(); } catch(e){}
    if (r && r.ok){ try { RITTAI.sync(); } catch(e){} say(it[2] + "を置きました（戻すで戻せます）"); }
    else if (!(r && (r.why === "clash" || r.why === "msg"))) say(it[2] + "は置けません：" + (window.WHY724 ? WHY724(r && r.why) : "その場所には置けません"));   /* CAD-725 */
    try { RITTAI.mark(null); } catch(e){}
    last = null; closeBand();
    return r || { ok: false };
  }
  /* CAD-1125（翔伍 12/15「見切りも触って有る無し変えれる様に」「見切りも種類いっぱいあるから選べる様に」「見切りか敷居有りにするかも」「ちゃんとカタログであるやつだけね」）：
     ドア1か所ごとに 自動／なし／見切り（カタログの商品）／敷居（カタログにデータがある時だけ）。見積と立体の両方に出る */
  function doorNear1124(h){ var best = null, bd = 700; try { (window.doorMikiri1120 ? doorMikiri1120(null) : []).forEach(function(d){ var dd = Math.hypot((h.x || 0) - d.x, (h.y || 0) - d.y); if (dd < bd){ bd = dd; best = d; } }); } catch(e){} return best; }
  function foot1124(id, h){
    if (typeof S === "undefined" || !S || !id) return;
    if (h && h.floor != null && Array.isArray(S.fl) && S.fl.length > 1 && h.floor !== (S.fi || 0) && S.fl[h.floor]){ try { flSwitch(h.floor); } catch(e){} }   /* 触った階のデータで調べる */
    var info = null; try { info = (window.doorMikiri1120 ? doorMikiri1120(null) : []).filter(function(d){ return d.id === id; })[0] || null; } catch(e){ info = null; }
    var ov = (S.dsl1124 || {})[id] || null, kn = function(k){ return window.ZOU935 && ZOU935.kn ? ZOU935.kn(k) : k; };
    var now = !info ? "畳の側は敷居（畳の設定で決まります）" : ov && ov.m === "none" ? "なし" : info.shikii ? "敷居（ドアのセットに入っている物）" + (ov ? "" : "・自動") : (ov && ov.m === "mikiri") || info.need ? "見切り：" + (ov && ov.z ? ov.z.label : "家じゅうの見切りと同じ") + (ov ? "" : "（自動・" + info.autoWhy + "）") : "なし（自動・床も板の向きも同じ）";
    function setOv(v){ try { pushUndo(); } catch(e){} S.dsl1124 = S.dsl1124 || {}; if (v) S.dsl1124[id] = v; else delete S.dsl1124[id]; try { save(); } catch(e){} try { RITTAI.sync(); } catch(e){} }
    function again(){ try { RITTAI.sync(); } catch(e){} foot1124(id, h); }
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800;color:var(--ink,#18202A)", "ドアの下"));
      btn(t, "閉じる", GRY, closeBand); b.appendChild(t);
      b.appendChild(mk("div", "font-size:12.5px;font-weight:700;color:var(--sub,#5B6673)", "今：" + now));
      if (!info){ return; }
      var r = mk("div", "display:flex;gap:6px;width:100%");
      var cur = ov ? ov.m : "auto", ON = ";background:#2563B0;color:#fff;border-color:#2563B0";
      btn(r, "自動", BTN + (cur === "auto" ? ON : ""), function(){ setOv(null); say(info.inc ? "ドアの下は自動（ドアのセットの敷居）にしました" : "ドアの下は自動にしました（床が違う所・板の向きが変わる所だけ見切り）"); foot1124(id, h); });
      btn(r, "なし", BTN + (cur === "none" ? ON : ""), function(){ setOv({ m: "none" }); say("このドアの下は見切りなしにしました"); foot1124(id, h); });
      btn(r, kn("mikiri"), BTN + (cur === "mikiri" ? ON : ""), function(){ closeBand(); if (!window.ZOU935){ setOv({ m: "mikiri" }); return; }
        ZOU935.open("mikiri", again, { auto: "家じゅうの見切りと同じ", set: function(v){ S.dsl1124 = S.dsl1124 || {}; S.dsl1124[id] = { m: "mikiri", z: v || null }; } }); });
      if (info.inc) btn(r, "敷居", BTN + (cur === "shikii" ? ON : ""), function(){ setOv({ m: "shikii" }); say("このドアの下は敷居にしました（ドアのセットに入っている敷居）"); foot1124(id, h); });   /* CAD-1126：敷居はドアのセットに入っている時だけ */
      b.appendChild(r);
      b.appendChild(mk("div", "font-size:11.5px;line-height:1.45;color:var(--sub,#5B6673)", (info.inc ? "自動＝敷居（このドアのセットに入っています）。" : "自動＝床が違う所・板の向きが変わる所だけ見切り。敷居は、敷居が入っているドアのセットを選んだ時だけ選べます。") + "見切りはカタログにある商品から選びます（見積と立体に出ます）"));
      if (window.ZOU935){ var r2 = mk("div", "display:flex;gap:6px;width:100%"); btn(r2, "家じゅうの見切りを選ぶ", GRY + ";flex:1 1 0", function(){ closeBand(); ZOU935.open("mikiri", again); }); b.appendChild(r2); }
    });
  }
  /* CAD-1127：回り縁（あり／なし・種類）。あり／なしは仕様の天井タブの［回り縁］と同じ設定（S.rfMawari） */
  function maw1127(h){
    if (typeof S === "undefined" || !S) return;
    var c = S.zou936 && S.zou936.mawaribuchi, on = !!S.rfMawari, ON = ";background:#2563B0;color:#fff;border-color:#2563B0";
    function set(v){ try { pushUndo(); } catch(e){} S.rfMawari = v; try { save(); } catch(e){} try { RITTAI.sync(); } catch(e){} maw1127(h); }
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800;color:var(--ink,#18202A)", "回り縁"));
      btn(t, "閉じる", GRY, closeBand); b.appendChild(t);
      b.appendChild(mk("div", "font-size:12.5px;font-weight:700;color:var(--sub,#5B6673)", "今：" + (on ? "あり（" + (c && c.label ? c.label : "種類はまだ選んでいない・材工の値段") + "）" : "なし")));
      var r = mk("div", "display:flex;gap:6px;width:100%");
      btn(r, "なし", BTN + (!on ? ON : ""), function(){ set(false); });
      btn(r, "あり", BTN + (on ? ON : ""), function(){ set(true); });
      btn(r, "種類", BTN, function(){ closeBand(); if (!S.rfMawari){ S.rfMawari = true; } ZOU935.open("mawaribuchi", function(){ try { RITTAI.sync(); } catch(e){} }, { auto: "選ばない（材工の値段のまま）" }); });
      b.appendChild(r);
      b.appendChild(mk("div", "font-size:11.5px;line-height:1.45;color:var(--sub,#5B6673)", "家じゅうの天井に回します（ユニットバスは除く）。種類はカタログにある商品から選びます（見積と立体に出ます）"));
    });
  }
  /* CAD-1151（翔伍 12/15「階段室の回してあるやつ。最近は無い方が多いから、ある、なし、選べる様にして」「白だと気づかなかったから、ついてるときわかる様にしてほしい」）：
     階段の吹き抜けの胴見切り（2階の床の高さで、吹き抜けの壁に回す見切り）。S.ksm1151＝{m:"on", z（選んだ商品。無い時はおまかせ＝木の色）, L（長さ mm。見積に使う）}。無い時は「なし」 */
  function ksm1151(h){
    if (typeof S === "undefined" || !S) return;
    var o = (S.ksm1151 && typeof S.ksm1151 === "object") ? S.ksm1151 : null, on = !!(o && o.m === "on"), ON = ";background:#2563B0;color:#fff;border-color:#2563B0";
    var lenNow = function(){ try { var q = window.RITTAI && RITTAI.ksm1151 ? RITTAI.ksm1151() : null; return q && q.L > 0 ? Math.round(q.L) : 0; } catch(e){ return 0; } };
    var Lk = function(){ var L = lenNow(); return L > 0 ? L : (o && +o.L > 0 ? +o.L : 0); };
    function set(v){ try { pushUndo(); } catch(e){} if (v) S.ksm1151 = v; else delete S.ksm1151; try { save(); } catch(e){} try { RITTAI.sync(); } catch(e){} ksm1151(h); }
    var auto = null; try { auto = window.ZOU935 && ZOU935.autoDou1151 ? ZOU935.autoDou1151() : null; } catch(e){ auto = null; }
    var cur = on ? (o.z || auto) : null;
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800;color:var(--ink,#18202A)", "吹き抜けの胴見切り"));
      btn(t, "閉じる", GRY, closeBand); b.appendChild(t);
      b.appendChild(mk("div", "font-size:12.5px;font-weight:700;color:var(--sub,#5B6673)", "今：" + (on ? "あり（" + (cur && cur.label ? cur.label + (o.z ? "" : "・おまかせ") : "高さ103・木の色") + "）" : "なし")));
      var r = mk("div", "display:flex;gap:6px;width:100%");
      btn(r, "なし", BTN + (!on ? ON : ""), function(){ set(null); say("胴見切りなしにしました"); });
      btn(r, "あり", BTN + (on ? ON : ""), function(){ var v = { m: "on", L: Lk() }; if (o && o.z) v.z = o.z; set(v); say("胴見切りを付けました（木の色の帯）"); });
      btn(r, "種類", BTN, function(){ closeBand(); if (!window.ZOU935 || !ZOU935.open) return; ZOU935.open("doumikiri", function(){ try { RITTAI.sync(); } catch(e){} ksm1151(h); }, { auto: "おまかせ（木の色）", set: function(v){ var w = { m: "on", L: Lk() }; if (v) w.z = v; S.ksm1151 = w; } }); });
      b.appendChild(r);
      b.appendChild(mk("div", "font-size:11.5px;line-height:1.45;color:var(--sub,#5B6673)", "2階の床の高さで、吹き抜けの壁にぐるっと回す見切りです。最近は付けない家が多いです。付けると、見積と立体に出ます"));
    });
  }
  /* CAD-1129（翔伍 12/15「巾木さわってからもできるといいな。その際はその部屋だけになるように」）：巾木を触ったら、その部屋だけの巾木（なし／あり／種類）。畳の部屋は畳の縁・畳の所の巾木も */
  function hbRoom1128(h){
    if (typeof S === "undefined" || !S || !h.room || !window.ZOU935){ if (window.ZOU935) ZOU935.open("habaki", function(){ try { RITTAI.sync(); } catch(e){} }); return; }
    var key = (S.fi || 0) + ":" + h.room, o = (S.hb1128 || {})[key] || null, g = S.zou936 && S.zou936.habaki, ON = ";background:#2563B0;color:#fff;border-color:#2563B0", nm = h.name || "この部屋";
    function set(v){ try { pushUndo(); } catch(e){} S.hb1128 = S.hb1128 || {}; if (v) S.hb1128[key] = v; else delete S.hb1128[key]; try { save(); } catch(e){} try { RITTAI.sync(); } catch(e){} hbRoom1128(h); }
    var tat = []; try { var cid = +String(h.room).replace(/^r/, ""), m = (roomStats(S.ch) || []).filter(function(q){ return q.cid === cid; })[0];
      if (m && m.bb) tat = (S.tatami || []).map(function(t, i){ return { t: t, i: i }; }).filter(function(q){ var t = q.t; return t && t.fk === "tatami" && t.x0 < m.bb.x1 - 50 && t.x1 > m.bb.x0 + 50 && t.y0 < m.bb.y1 - 50 && t.y1 > m.bb.y0 + 50; }); } catch(e){ tat = []; }
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800;color:var(--ink,#18202A)", nm + "の巾木（この部屋だけ）"));
      btn(t, "閉じる", GRY, closeBand); b.appendChild(t);
      b.appendChild(mk("div", "font-size:12.5px;font-weight:700;color:var(--sub,#5B6673)", "今：" + (o && o.m === "none" ? "なし" : o && o.z ? o.z.label : "家じゅうの巾木と同じ（" + (g && g.label ? g.label : "床に合わせて自動") + "）")));
      var r = mk("div", "display:flex;gap:6px;width:100%");
      btn(r, "なし", BTN + (o && o.m === "none" ? ON : ""), function(){ set({ m: "none" }); say(nm + "は巾木なしにしました"); });
      btn(r, "あり", BTN + (!o || o.m === "on" ? ON : ""), function(){ set(o && o.z ? { m: "on", z: o.z } : null); });
      btn(r, "種類", BTN, function(){ closeBand(); ZOU935.open("habaki", function(){ try { RITTAI.sync(); } catch(e){} hbRoom1128(h); }, { auto: "家じゅうの巾木と同じ", set: function(v){ S.hb1128 = S.hb1128 || {}; if (v) S.hb1128[key] = { m: "on", z: v }; else delete S.hb1128[key]; } }); });
      b.appendChild(r);
      if (tat.length && typeof tatSheet === "function"){ var r3 = mk("div", "display:flex;gap:6px;width:100%"); btn(r3, "畳の縁（畳寄せ・畳框）・畳の所の巾木", GRY + ";flex:1 1 0", function(){ closeBand(); try { tatSheet(tat[0].i); } catch(e){} }); b.appendChild(r3); }
      if (h.wall != null && h.side != null){   /* CAD-1130：この面だけ（アクセントクロスの面など） */
        var fk = (S.fi || 0) + ":f" + h.wall + ":" + h.side, fo = (S.hb1128 || {})[fk] || null;
        var setF = function(v){ try { pushUndo(); } catch(e){} S.hb1128 = S.hb1128 || {}; if (v){ v.room = h.room; v.name = nm; v.L = window.faceLen1130 ? faceLen1130(h.wall) : 0; S.hb1128[fk] = v; } else delete S.hb1128[fk]; try { save(); } catch(e){} try { RITTAI.sync(); } catch(e){} hbRoom1128(h); };
        b.appendChild(mk("div", "font-size:11px;font-weight:700;color:var(--sub,#5B6673);margin-top:2px", "この面だけ：" + (fo ? (fo.m === "none" ? "なし" : fo.z ? fo.z.label : "あり") : "部屋と同じ")));
        var rf = mk("div", "display:flex;gap:6px;width:100%");
        btn(rf, "部屋と同じ", BTN + (!fo ? ON : ""), function(){ setF(null); });
        btn(rf, "この面なし", BTN + (fo && fo.m === "none" ? ON : ""), function(){ setF({ m: "none" }); say("この面だけ巾木なしにしました"); });
        btn(rf, "この面の種類", BTN + (fo && fo.m === "on" ? ON : ""), function(){ closeBand(); ZOU935.open("habaki", function(){ try { RITTAI.sync(); } catch(e){} hbRoom1128(h); }, { auto: false, set: function(v){ if (v) setF({ m: "on", z: v }); } }); });
        b.appendChild(rf);
      }
      var r2 = mk("div", "display:flex;gap:6px;width:100%"); btn(r2, "家じゅうの巾木を選ぶ", GRY + ";flex:1 1 0", function(){ closeBand(); ZOU935.open("habaki", function(){ try { RITTAI.sync(); } catch(e){} }); }); b.appendChild(r2);
    });
  }
  /* ===== CAD-1167：通路にドア（翔伍 12/16「ここにドア付けたいのに違うところにつくしかできない」→「そういうことです」）=====
     床を触った所から、縦・横に壁を探し、両側に向かい合う壁がある細い所（壁の面と面の間 650〜1750＝芯 910〜1,820 の廊下・ホール。部屋の名前が階段・廊下・ホール・通路・玄関の所だけ）を通路とみる。
     ［＋ ここにドア］＝両側の壁の芯から芯まで間仕切りを入れて（平面図で間仕切りをなぞった時と同じ計算）、その真ん中に、いつものドアを選ぶ流れ（KAKU2.choose）。
     リフォームでは足した間仕切りは「新しく作る壁」にする（見積に入る）。戻すで戻せる */
  function gap1167(h){
    if (h.name && !/階段|廊下|ろうか|ホール|通路|玄関|土間/.test(h.name)) return null;   /* 通路（階段・廊下・ホール・玄関）だけ。部屋の中には出さない */
    var p = null; try { p = ptOf(h); } catch(e){} if (!p || !isFinite(p[0]) || !isFinite(p[1])) return null;
    var m = null; try { m = MADO.read(); } catch(e){} var W = (m && m.walls) || []; if (!W.length) return null;
    var best = null;
    [[1, 0], [0, 1]].forEach(function(dv){
      var hit = [null, null];
      W.forEach(function(w){ if (!w || !w.a || !(w.len > 0) || w.state === "remove") return;
        if (Math.abs(w.ux * dv[0] + w.uy * dv[1]) > .1) return;   /* 線の向きに直角な壁だけ */
        var den = dv[0] * w.uy - dv[1] * w.ux; if (Math.abs(den) < 1e-9) return;
        var ax = w.a[0] - p[0], ay = w.a[1] - p[1], t = (ax * w.uy - ay * w.ux) / den, s2 = (ax * dv[1] - ay * dv[0]) / den;
        if (s2 < -5 || s2 > w.len + 5) return; var k = t > 0 ? 0 : 1, d = Math.abs(t);
        if (!hit[k] || d < hit[k].d) hit[k] = { d: d, th: w.th || 120 }; });
      if (!hit[0] || !hit[1]) return;
      var cc = hit[0].d + hit[1].d, inW = cc - hit[0].th / 2 - hit[1].th / 2;
      if (inW < 650 || inW > 1750) return;   /* 廊下・ホール（芯 1,820 まで）。それより広いのは部屋なので出さない */
      if (!best || cc < best.cc) best = { cc: cc, inW: inW, a: [p[0] + dv[0] * hit[0].d, p[1] + dv[1] * hit[0].d], b: [p[0] - dv[0] * hit[1].d, p[1] - dv[1] * hit[1].d] };
    });
    return best;
  }
  function gapDoor1167(h, g){
    if (!window.KAKU2 || !KAKU2.choose || !KAKU2.state().usable){ say("ドアを付けるのは、平面図から立体を開いた時だけです"); return; }
    var f = null; try { f = HB.__pdFinish127; } catch(e){} if (typeof f !== "function"){ say("間仕切りを入れる部品が見つかりません"); return; }
    var n0 = (S.parts2D || []).length, P = [], i;
    for (i = 0; i <= 8; i++) P.push([g.a[0] + (g.b[0] - g.a[0]) * i / 8, g.a[1] + (g.b[1] - g.a[1]) * i / 8]);
    HB.__pdNear1057 = 110; try { f(P); } catch(e){ try { console.warn("CAD-1167", e); } catch(x){} } HB.__pdNear1057 = 0;
    var add = (S.parts2D || []).slice(n0); if (!add.length){ say("ここには壁を入れられませんでした"); return; }
    add.forEach(function(q){ if (!q.state) q.state = "new"; }); try { save(); } catch(e){}
    var c = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2];
    closeBand(); try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { RITTAI.sync(); } catch(e){}
    want3d = true; setTimeout(function(){ try { KAKU2.choose({ where: "part", room: h.name || "", p: c }); } catch(e){ say("ドアを選ぶ画面を開けませんでした"); } }, 60);
    say("通路を壁でふさぎました。ドアを選んでください（戻すで戻せます）");
  }
  window.__gap1167 = { gap: gap1167, door: gapDoor1167 };   /* 検査用 */
  function cands(h, tray){   /* CAD-847：平面図と同じ並び（見出し：この〇〇に付ける［＋付ける］／この〇〇を直す）。［付ける］の並びは、押す＝青い印の所・引っぱる＝離した所 */
    var where = h.kind, nm = W(where), ub47 = !!(h.room && window.isUbRoom1147 && isUbRoom1147(h.room));   /* CAD-1148：ユニットバスの中（翔伍 12/15「風呂でもできてしまうよ」） */
    if (where === "wall" && !tray && h.sw && isFinite(h.z) && (h.ksm || (isFinite(h.ksz) && Math.abs(h.z - h.ksz) <= 160))){ ksm1151(h); return; }   /* CAD-1151：吹き抜けの壁の、2階の床の高さ（胴見切りの所）を触った */
    if (where === "wall" && !tray && !ub47 && isFinite(h.z) && window.ZOU935 && ZOU935.open){   /* CAD-1122：巾木の所（床から巾木の高さ＋30まで）を触ったら、巾木を選ぶ画面 */
      var hb22 = 60; try { var c22 = S.zou936 && S.zou936.habaki; if (c22 && +c22.H > 0) hb22 = +c22.H; } catch(e){}
      if (h.sw !== "dn" && h.z - (h.lv || 0) <= hb22 + 30){ hbRoom1128(h); return; }   /* CAD-1129：巾木を触った＝この部屋の巾木（CAD-1151：2階の吹き抜けの壁には巾木が無い） */
      var mw27 = 22; try { var c27 = S.zou936 && S.zou936.mawaribuchi; if (c27 && +c27.H > 0) mw27 = +c27.H; } catch(e){}
      if (h.sw !== "up" && isFinite(h.ch) && h.ch - (h.z - (h.lv || 0)) <= mw27 + 40){ maw1127(h); return; }   /* CAD-1127：天井ぎわ（回り縁の所）を触った（CAD-1151：1階の吹き抜けの壁には天井が無い） */
    }
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:14px;font-weight:800;color:var(--ink,#18202A)", (h.name ? h.name + "の" : "") + nm));
      btn(t, "閉じる", GRY, closeBand); b.appendChild(t);
      if (where === "wall"){ var why734 = ""; try { why734 = KAKU2.fxWhyAt ? KAKU2.fxWhyAt(ptOf(h)) : ""; } catch(e){} if (why734) b.appendChild(mk("div", "font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px", why734)); }
      try { var vw = RITTAI.view(); if (where === "floor" && h.room && vw && vw !== "eye"){ var r0 = mk("div", "display:flex;gap:6px"); btn(r0, "ここへ降りる（部屋の中を見る）", BTN.replace("flex:1 1 0", "flex:1 1 auto") + ";background:#2563B0;color:#fff", function(){ closeBand(); try { RITTAI.view("eye"); setTimeout(function(){ try { RITTAI.jump(h.room); } catch(e){} }, 850); } catch(e){} }); b.appendChild(r0); } } catch(e){}   /* CAD-727 */
      var top = window.KOHO ? KOHO.cands({ where: where, room: h.name || "", mode: isRf() ? "rf" : "zo" }) : [];
      if (ub47) top = top.filter(function(it){ return it[0] === "fx" ? /^(rail|towel)$/.test(it[1]) : !(it[0] === "tk" && it[1] === "floor"); });   /* CAD-1148：ユニットバスの中に付く物だけ */
      if (tray){
        b.appendChild(mk("div", "font-size:11px;font-weight:700;color:var(--sub,#5B6673)", (function(){ var mc = window.RITTAI && RITTAI.myCol ? RITTAI.myCol() : null; return "押すと" + (mc ? mc.n : "青い") + "印の所に付きます。引っぱると、離した所に付きます"; })()));
        var r = mk("div", ""); r.className = "p847tray";
        top.forEach(function(it){ var bb = document.createElement("button"); bb.type = "button"; bb.textContent = it[2].replace(/（.*?）/g, ""); if (KOHO.deco) KOHO.deco(bb, it); drag3d847(bb, it, h); r.appendChild(bb); });   /* CAD-1173：絵付き */
        var sub = function(label, fn){ var bb = document.createElement("button"); bb.type = "button"; bb.className = "sub"; bb.textContent = label; bb.onclick = fn; r.appendChild(bb); };
        if (where === "wall" && window.KAKU2 && KAKU2.choose){   /* CAD-711：触った壁に付けられる建具だけ（外壁／間仕切りで分ける） */
          var wt = "part"; try { var w0 = (MADO.read().walls || []).find(function(q){ return q.id === h.wall; }); if (w0 && w0.t === "e") wt = "ext"; } catch(e){}
          sub("ドア・窓", function(){ if (!KAKU2.state().usable){ say("付けるのは、平面図から立体を開いた時だけです"); return; } var pt = ptOf(h); closeBand(); want3d = true; KAKU2.choose({ where: wt, room: h.name || "", p: pt }); });
        }
        sub("ほか", function(){ more(h); }); sub("戻る", function(){ cands(h); });
        b.appendChild(r); return;
      }
      b.appendChild(mk("div", "font-size:11px;font-weight:700;color:var(--sub,#5B6673)", "この" + nm + "に付ける"));
      var pb = document.createElement("button"); pb.type = "button"; pb.className = "p847put"; var mc869 = window.RITTAI && RITTAI.myCol ? RITTAI.myCol() : null; pb.innerHTML = '＋ 付ける<span style="font-size:11.5px;font-weight:700;color:' + (mc869 ? mc869.c : "#2563B0") + ';margin-left:6px">■ ' + (mc869 ? mc869.n + "の" : "青い") + '印の所</span>'; pb.onclick = function(){ cands(h, true); }; b.appendChild(pb);
      if (where === "floor" && !ub47){ var gp67 = gap1167(h); if (gp67){ var gb = document.createElement("button"); gb.type = "button"; gb.className = "p847put"; gb.style.marginTop = "6px"; gb.innerHTML = '＋ ここにドア<span style="font-size:11.5px;font-weight:700;color:var(--sub,#5B6673);margin-left:6px">通路を壁でふさいで付ける（幅 ' + Math.round(gp67.inW).toLocaleString("ja-JP") + '）</span>'; gb.onclick = function(){ gapDoor1167(h, gp67); }; b.appendChild(gb); } }   /* CAD-1167 */
      if (ub47){ b.appendChild(mk("div", "font-size:12px;line-height:1.45;color:var(--sub,#5B6673);background:#F3F5F8;border-radius:8px;padding:6px 8px", "ユニットバスの中は、メーカーのパネル（壁・天井・床）です。仕上げ・巾木・回り縁・間接照明は付けられません（手すり・タオル掛けは［＋付ける］から）")); return; }   /* CAD-1148：直す物（仕上げ・巾木・回り縁・間接照明）は出さず、理由を出す */
      var fx = mk("div", "display:flex;gap:6px;align-items:center;width:100%"), nfx = 0;
      if (where === "ceil" && window.WCAT828 && WCAT828.pick){ nfx++; btn(fx, "仕上げ", GRY + ";flex:1 1 0", function(){ var pt = ptOf(h); closeBand(); ceilFin839(pt, h.name || ""); }); }   /* CAD-839：天井の仕上げ */
      if ((where === "wall" || where === "floor") && window.KAKU3 && KAKU3.fin){ nfx++; btn(fx, where === "wall" ? "この面の仕上げ" : "仕上げ", GRY + ";flex:1 1 0", function(){ var pt = ptOf(h); closeBand(); if (where === "wall") KAKU3.fin.wall(pt, { from3d: true }); else KAKU3.fin.floor3d(pt, h.name || ""); watchSync(); }); }   /* CAD-744 */
      if (where === "wall" && window.ZOU935 && ZOU935.open){ nfx++; btn(fx, "巾木", GRY + ";flex:1 1 0", function(){ hbRoom1128(h); }); }   /* CAD-1122：巾木（種類・高さ・厚み・色をカタログの商品から） */
      if (where === "floor" && h.step && window.ZOU935){ nfx++; btn(fx, "上がり框", GRY + ";flex:1 1 0", function(){ closeBand(); ZOU935.open("kamachi", function(){ try { RITTAI.sync(); } catch(e){} }); }); btn(fx, "玄関巾木", GRY + ";flex:1 1 0", function(){ closeBand(); ZOU935.open("genkanHaba", function(){ try { RITTAI.sync(); } catch(e){} }); }); }   /* CAD-1127：段を触った時は框・玄関巾木 */
      if (where === "wall" && !ub47 && typeof partFormSheet292 === "function"){ var pj68 = -1; try { pj68 = (S.parts2D || []).findIndex(function(q){ return q && q.nid && q.nid === h.wall; }); } catch(e){}   /* CAD-1168（翔伍 12/16「腰壁にしたいのにできん」）：立体の間仕切りでも、平面図と同じ［腰壁・垂れ壁］（形・高さ） */
        if (pj68 >= 0){ nfx++; btn(fx, "腰壁・垂れ壁", GRY + ";flex:1 1 0", function(){ closeBand(); partFormSheet292(pj68); var iv68 = setInterval(function(){ var md = document.getElementById("modal"); if (md && !md.hidden) return; clearInterval(iv68); try { RITTAI.sync(); } catch(e){} }, 300); }); } }
      if (where === "wall" && window.ZOU935){ nfx++; btn(fx, "回り縁", GRY + ";flex:1 1 0", function(){ maw1127(h); }); }
      if (window.KAN1140 && KAN1140.from3d){ nfx++; btn(fx, "間接照明", GRY + ";flex:1 1 0", function(){ var pt = ptOf(h); closeBand(); KAN1140.from3d(h, pt); }); }   /* CAD-1141：間接照明（形を選ぶ→断面の絵で寸法・ライト。立体は夜に） */
      if (where === "floor"){ var dn24 = doorNear1124(h); if (dn24){ nfx++; btn(fx, "ドアの下", GRY + ";flex:1 1 0", function(){ foot1124(dn24.id, h); }); } }   /* CAD-1125：なしにしたドアでも、近くの床を触れば見切り・敷居を出せる */
      if (nfx > 4){ fx.style.flexWrap = "wrap"; [].slice.call(fx.children).forEach(function(c){ c.style.flex = "1 1 30%"; }); }   /* CAD-1168：5つ以上は2段に */
      if (nfx){ b.appendChild(mk("div", "font-size:11px;font-weight:700;color:var(--sub,#5B6673)", "この" + nm + "を直す")); b.appendChild(fx); }
    });
  }
  /* CAD-847：並びの物を引っぱって、立体の上で離した所に付ける（指の先に青い印が付いてくる） */
  function drag3d847(b, it, h0){
    var st = null, gh = null, raf = 0;
    b.addEventListener("pointerdown", function(e){ if (!e.isPrimary) return; st = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId, h: null }; try { b.setPointerCapture(e.pointerId); } catch(x){} });
    b.addEventListener("pointermove", function(e){ if (!st || e.pointerId !== st.id) return;
      if (!st.on){ if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 12) return; st.on = true; gh = document.createElement("div"); gh.id = "p847ghost"; gh.textContent = it[2].replace(/（.*?）/g, ""); document.body.appendChild(gh); }
      e.preventDefault(); gh.style.transform = "translate(" + Math.round(e.clientX + 14) + "px," + Math.round(e.clientY - 40) + "px)";
      var cx = e.clientX, cy = e.clientY; if (!raf) raf = requestAnimationFrame(function(){ raf = 0; if (!st) return; var hh = null; try { hh = RITTAI.hit(cx, cy); } catch(x){} st.h = hh; try { RITTAI.mark(hh || null); } catch(x){} });   /* CAD-1022：並びから引っぱって置く時も虫眼鏡は出さない（青い印が付いてくる） */
    });
    var end = function(e){ if (!st || e.pointerId !== st.id) return; var s2 = st; st = null; try { b.releasePointerCapture(e.pointerId); } catch(x){} if (gh){ gh.remove(); gh = null; } try { if (RITTAI.loupe) RITTAI.loupe(null); } catch(x){}
      if (!s2.on){ if (e.type === "pointerup") put(it, h0); return; }
      var hh = null; try { hh = RITTAI.hit(e.clientX, e.clientY); } catch(x){}
      if (e.type !== "pointerup" || !hh){ try { RITTAI.mark(null); } catch(x){} say("壁・床・天井の上で離すと、そこに付きます"); return; }
      var r = put(it, hh);
      try { var nid = r && r.ok && r.r && r.r.ids ? r.r.ids[0] : null, f = nid ? (S.fx || []).find(function(q){ return q && q.nid === nid; }) : null;   /* 壁の点の物は、離した高さに */
        if (f && typeof f.z === "number" && hh.kind === "wall" && isFinite(hh.z)){ MADO.write([{ op: "set", id: nid, z: Math.max(100, Math.round(hh.z / 10) * 10) }]); RITTAI.sync(); } } catch(x){} };
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("click", function(e){ e.preventDefault(); });
  }
  /* その他：その場所に置ける物を全部（分け方は平面図と同じ）。選ぶ間だけ帯が伸びる */
  function more(h){
    var G = window.KOHO ? KOHO.all(h.kind) : [];
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;font-size:13px;font-weight:800", (h.name ? h.name + "の" : "") + W(h.kind) + "に置く物"));
      btn(t, "もどる", GRY, function(){ cands(h); }); b.appendChild(t);
      var box = mk("div", "max-height:40vh;overflow:auto");
      G.forEach(function(g){
        box.appendChild(mk("div", "margin:8px 0 4px;font-size:12px;font-weight:800;color:var(--sub,#5B6673)", g[0]));
        var gr = mk("div", "display:grid;grid-template-columns:repeat(3,1fr);gap:6px");
        g[1].forEach(function(it){ var b73 = btn(gr, it[2].replace(/（.*?）/g, ""), BTN.replace("flex:1 1 0;", ""), function(){ put(it, h); }); if (KOHO.deco) KOHO.deco(b73, it); });   /* CAD-1173：平面図の道具と同じ絵 */
        box.appendChild(gr);
      });
      b.appendChild(box);
    });
  }
  /* CAD-839：天井の仕上げ（翔伍「天井仕上がりが変えれない」）。触った部屋の天井を、カタログ（クロス・天井材・羽目板）から選ぶ。選んだら続けてほかの部屋の天井にも */
  function roomP839(pt){ var q = null; try { q = roomAt(pt[0], pt[1]); } catch(e){} return q ? Object.assign({}, q, { p: q.p || [pt[0], pt[1]] }) : null; }
  function ceilSet839(pt, it){
    var r = roomP839(pt); if (!r || !window.WCAT828) return false;
    try { pushUndo(); } catch(e){} WCAT828.set(r, "c", it); try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { RITTAI.sync(); } catch(e){}
    return true;
  }
  function ceilFin839(pt, nm){
    var r = roomP839(pt); if (!r){ say("部屋の中の天井を触ってください"); return; }
    WCAT828.pick(r, "c", null, null, function(it){ if (!it) return;
      if (ceilSet839(pt, it)){ var L = it.maker + " " + it.name + (it.colName ? "・" + it.colName : ""); say((nm ? nm + "の" : "") + "天井を「" + L + "」にしました（戻すで戻せます）"); REN839.start({ mode: "ceil", cat: it, label: L }); } });
  }
  /* CAD-839：続けて貼る（翔伍「連続して貼れる様に」）。選んだ物を覚えておき、次に触った壁（天井）へそのまま貼る。下の帯の［終わる］で止める */
  window.REN839 = (function(){
    var cur = null, el = null;
    function bar(){
      if (!cur){ if (el){ el.remove(); el = null; } return; }
      if (!el){ el = document.createElement("div"); el.id = "ren839"; document.body.appendChild(el); }
      var w = cur.mode === "ceil" ? "天井" : "壁";
      el.innerHTML = '<div class="t">続けて貼る：' + w + 'を触ると同じ物を貼ります<b></b></div><button type="button">終わる</button>';
      el.querySelector("b").textContent = cur.label || ""; try { if (window.PEN1048 && PEN1048.holdArt){ var sw74 = sw1174(cur), c74 = cur && (cur.cat || (cur.c && cur.c.cat)), hk75 = c74 ? "cross" : (cur.it && window.KOHO && KOHO.heldKey ? KOHO.heldKey({ put: cur.it[0], k: cur.it[1] }) : ""), ha69 = hk75 ? PEN1048.holdArt(cur.label || "", "", 1, hk75, c74 ? sw74 : "") : PEN1048.holdArt((c74 && (c74.colName || c74.name)) || cur.label || "", sw74); if (hk75){ ha69.style.width = "84px"; ha69.style.height = "77px"; } else { ha69.style.width = "90px"; ha69.style.height = (sw74 ? 66 : 60) + "px"; } el.insertBefore(ha69, el.firstChild); } } catch(e){}   /* CAD-1169 */ el.querySelector("button").onclick = function(){ stop(); say("続けて貼るのを終わりました"); };
    }
    function sw1174(o){   /* CAD-1174（翔伍 12/16「やって」）：続けて貼る時の手の札に、選んだカタログの色・柄の見本（立体の仕上げ選びと同じ見本の絵）。カタログでない物は道具の絵 */
      try { var c = o && (o.cat || (o.c && o.c.cat)); if (c && window.RITTAI && RITTAI.swatchTx){ var u = RITTAI.swatchTx(c.tx || "cloth", c.hex || "#dddddd", 120); if (u) return u; }
        if (o && o.it && window.KOHO && KOHO.icon) return KOHO.icon(o.it); } catch(e){} return ""; }
    function start(o){ cur = o || null; bar(); }
    function stop(){ cur = null; bar(); }
    function tap(h, pt){
      if (!cur) return false;
      if (cur.mode === "ceil"){
        if (h.kind !== "ceil"){ say("天井を触ってください（終わる時は下の［終わる］）"); return true; }
        if (ceilSet839(pt, cur.cat)) say((h.name ? h.name + "の" : "") + "天井も「" + cur.label + "」にしました"); else say("部屋の中の天井を触ってください");
        return true;
      }
      if (h.kind !== "wall"){ say("壁を触ってください（終わる時は下の［終わる］）"); return true; }
      if (cur.mode === "wp841" && window.WP841){ var r1 = WP841.again(pt, cur.c); if (!(r1 && r1.ok)) say("ここには貼れません：" + (window.WHY724 ? WHY724(r1 && r1.why) : "壁の近くを触ってください")); else if (cur.c.rng !== "rect") say("ここにも「" + cur.label + "」を貼りました"); return true; }   /* CAD-841 */
      if (!window.KAKU3 || !KAKU3.fin) return false;
      if (cur.mode === "part"){ KAKU3.fin.part839(pt, cur.it, cur.cat); return true; }
      if (cur.mode === "face"){ var r = KAKU3.fin.face839(pt, cur.cat); say(r.ok ? "この面も「" + cur.label + "」にしました" : "ここには貼れません：" + (window.WHY724 ? WHY724(r.why) : "壁の近くを触ってください")); return true; }
      return false;
    }
    try { RITTAI.watch(function(ev){ if (ev === "close") stop(); }); } catch(e){}
    return { start: start, stop: stop, tap: tap, on: function(){ return !!cur; }, cur: function(){ return cur; } };
  })();
  function onHit(h, why){
    if (why === "close"){ on = false; band = null; last = null; return; }
    if (why === "hold"){ if (h && (h.kind === "thing" || h.kind === "sash") && !moving && !(window.REN839 && REN839.on())) pick(h, "move"); return; }   /* CAD-911（Fable）：物の上で指を止めた＝つまむ → その物の［動かす］をそのまま開く（立体が、その指を引き継ぐ） */
    if (h && moving && (h.kind === "floor" || h.kind === "wall" || h.kind === "ceil")){ moveTo(h); return; }
    if (h && window.REN839 && REN839.on() && (h.kind === "wall" || h.kind === "ceil" || h.kind === "floor" || h.kind === "thing")){ if (REN839.tap(h, ptOf(h))) return; }   /* CAD-839：続けて貼っている間は、触った所へ同じ物を貼る */
    if (h && h.kind === "thing" && h.list === "mk1120" && h.id){ foot1124(String(h.id).replace(/^mk1120:/, ""), h); return; }   /* CAD-1125：ドアの下の見切り・敷居を触った */
    if (h && h.sx != null && window.KAN1140 && RITTAI.kan && RITTAI.kan.at){ var kn1142 = null; try { kn1142 = RITTAI.kan.at(h.sx, h.sy, h); } catch(e){} if (kn1142){ closeBand(); KAN1140.open(kn1142, "3d"); return; } }   /* CAD-1143：間接照明（下がり天井・幕板・LED）を触った→その帯 */
    if (h && (h.kind === "thing" || h.kind === "sash")){ pick(h); return; }   /* CAD-723：置いてある物・建具をタップ→その物の帯 */
    if (!h || (h.kind !== "wall" && h.kind !== "floor" && h.kind !== "ceil")){ try { RITTAI.mark(null); } catch(e){} say("壁・床・天井をタップしてください"); return; }
    if (h.floor != null && typeof S !== "undefined" && Array.isArray(S.fl) && S.fl.length > 1 && h.floor !== (S.fi || 0) && S.fl[h.floor]){ try { flSwitch(h.floor); } catch(e){} }   /* CAD-709：触った階に切り替えてから置く */
    try { var rr = (RITTAI.rooms() || []).find(function(q){ return q.id === h.room; }); if (rr && rr.name) h.name = rr.name; } catch(e){}
    /* CAD-712：ドア・窓を持っている間は、壁をタップするたびに同じ物が付く */
    try { var K2 = window.KAKU2, sp = K2 && K2.state().tool === "put" ? K2.spec() : null;
      if (sp && sp.put && sp.copy1047){ var pt47 = ptOf(h), r47 = K2.placeAt(pt47[0], pt47[1]); if (r47 && r47.ok){ try { RITTAI.sync(); } catch(e){} say(sp.label.replace(/^同じ物：/, "") + "を置きました（続けて置けます）"); } else if (!(r47 && (r47.why === "clash" || r47.why === "msg"))) say("ここには置けません" + (window.WHY724 && r47 && r47.why ? "：" + WHY724(r47.why) : "（壁・床の近くをタップしてください）")); hold(sp); return; }   /* CAD-1047：［同じ物］で持った設備・電気・照明 */
      if (sp && !sp.put && h.kind === "wall"){ var pt2 = ptOf(h), r2 = K2.placeAt(pt2[0], pt2[1]); if (r2 && r2.ok){ try { RITTAI.sync(); } catch(e){} say(sp.label + "を付けました（続けて付けられます）"); } else if (!(r2 && r2.why === "clash")) say(sp.label + "は付けられません：" + (window.WHY724 ? WHY724(r2 && r2.why) : "")); hold(sp); return; }
      if (sp && !sp.put){ hold(sp); say("付けたい壁をタップしてください"); return; } } catch(e){}   /* 部屋の名前は立体の部屋一覧から（hit.name は名前の無い部屋で「B」などの記号になるため） */
    last = h;
    try { RITTAI.mark(h, h.kind === "wall" ? 300 : 450, h.kind === "wall" ? 300 : 450); } catch(e){}
    cands(h); if (band) band.__c869 = 1;
  }
  /* CAD-710：［置く］を押さなくても、触った所に候補。歩くのが棒（スティック）の時は足あとを出さない（足あとが置きたい所の邪魔になるため）。足あとで歩く設定の時は、足あとのタップだけ歩く */
  function mode(){ var st = false; try { st = RITTAI.ctl() === "stick"; } catch(e){} return st ? null : { walk: true }; }
  function closeBand(){ last = null; try { RITTAI.mark(null); } catch(e){} try { RITTAI.bar(null); } catch(e){} band = null; }
  function start(){ on = true; RITTAI.touch(onHit, mode()); }
  function stop(){ on = false; last = null; try { RITTAI.mark(null); } catch(e){} try { RITTAI.touch(null); } catch(e){} try { RITTAI.bar(null); } catch(e){} band = null; }
  setInterval(function(){ try { if (!RITTAI.isOpen()) return; var want = mode() ? "walk" : "only"; if (RITTAI.touching() !== want) start(); } catch(e){} }, 1000);   /* 歩き方の設定を変えた時も合わせる */
  RITTAI.watch(function(ev){ if (ev === "open") setTimeout(start, 0); else if (ev === "close"){ on = false; last = null; band = null; } else if (ev === "walk" && band && band.__c869 && !moving) closeBand(); });   /* CAD-869：丸で歩き出したら、触った所の欄は閉じる（要らない欄を開いたままにしない） */
  var want3d = false;
  /* ===== CAD-723：立体で、置いてある物・建具を触って直す（消す・回す・動かす・大きさ・種類・吊元・開き勝手） ===== */
  var moving = null;
  function idx(list, id){ var a = S[list] || []; for (var i = 0; i < a.length; i++){ if ((a[i].nid || a[i].id) === id) return i; } return -1; }
  function after(msg){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { RITTAI.sync(); } catch(e){} if (msg) say(msg); }
  function edit(fn, msg){ try { pushUndo(); fn(); save(); } catch(e){ try { console.warn("CAD-723", e); } catch(x){} say("うまくいきませんでした"); return; } after(msg); }
  function del(list, id){ var ok = false; try { var r = MADO.write([{ op: "remove", id: id }]); ok = !!(r && r.ok); } catch(e){} try { window.SND1047 && SND1047.play("del"); } catch(e){}   /* CAD-1047 */
    if (!ok){ var i = idx(list, id); if (i >= 0) edit(function(){ S[list].splice(i, 1); }, "消しました（戻すで戻せます）"); else say("消せませんでした"); }
    else after("消しました（戻すで戻せます）");
    moving = null; closeBand(); }
  function nm(list, o){ var K = { bath: "ユニットバス（浴槽）", kitchen: "キッチン", wc: "トイレ", ub: "ユニットバス", senmen: "洗面化粧台", stair: "階段", down: "ダウンライト", ceil: "シーリング", outlet: "コンセント", switch: "スイッチ", tv: "テレビ端子" };
    if (list === "sashes") return (o.cat || "") + " " + (o.name || "") + "　" + o.w + "×" + o.h; if (list === "tenken" && (o.k === "ceil" || o.k === "floor")) return o.k === "ceil" ? "天井点検口" : "床下点検口";   /* CAD-1022：天井点検口が「シーリング」と出ていた */
    var F0 = null; try { F0 = (typeof FK !== "undefined" && FK[o.k]) ? FK[o.k][0] : null; } catch(e){}
    var T0 = null; try { T0 = (list === "tenken" && typeof TKN !== "undefined" && TKN[o.k]) ? TKN[o.k] : null; } catch(e){}   /* CAD-1043：下駄箱が「geta」と英語で出ていた。置いた物の名前は図面と同じ TKN から */
    return K[o.k] || T0 || F0 || "置いた物"; }   /* CAD-760：壁の物の名前は FK から（aircon などが英語で出ていた） */
  /* CAD-929：種類を増やす（扉の色・キッチンの形・スイッチのデザイン）。色の見本つきで選ぶ帯。選んだら閉じる */
  function colBand929(title, pal, cur, fn){
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;min-width:0;font-size:13px;font-weight:800;color:var(--ink,#18202A);overflow:hidden;text-overflow:ellipsis;white-space:nowrap", title));
      btn(t, "閉じる", GRY, function(){ closeBand(); }); b.appendChild(t);
      var r = mk("div", "display:grid;grid-template-columns:repeat(" + (pal.length <= 4 ? 2 : 3) + ",1fr);gap:6px");
      pal.forEach(function(x){ var bb = btn(r, x[1], BTN, function(){ closeBand(); fn(x[0]); }); bb.style.minWidth = "0";
        if (x[2]){ var sp = mk("span", "display:inline-block;width:18px;height:18px;border-radius:4px;margin-right:6px;vertical-align:-4px;border:1px solid #9AA3AD;background:" + x[2]); bb.insertBefore(sp, bb.firstChild); }
        if (x[0] === cur) bb.style.outline = "3px solid #2563B0"; });
      b.appendChild(r);
    });
  }
  function bandFor(title, btns){
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      t.appendChild(mk("div", "flex:1 1 auto;min-width:0;font-size:13px;font-weight:800;color:var(--ink,#18202A);overflow:hidden;text-overflow:ellipsis;white-space:nowrap", title));
      btn(t, "閉じる", GRY, function(){ moving = null; closeBand(); }); b.appendChild(t);
      var r = mk("div", "display:flex;gap:6px;flex-wrap:wrap");
      btns.forEach(function(x){ btn(r, x[0], (x[2] ? GRY.replace("color:var(--ink,#18202A)", "color:#B91C1C") : BTN).replace("flex:1 1 0", "flex:1 1 auto").replace("flex:0 0 auto", "flex:1 1 auto"), x[1]); });
      b.appendChild(r);
    });
  }
  function pick(h, auto){
    if (auto === "move"){ var l911 = h.kind === "sash" ? "sashes" : (h.list || ""), i911 = idx(l911, h.id), o911 = i911 >= 0 ? S[l911][i911] : null; if (!o911 || l911 === "below" || o911.k === "stair" || !window.RITTAI || typeof RITTAI.adjust !== "function") return; }   /* CAD-911：つまめるのは、ここで直せる物だけ（階段はつままない） */
    moving = null;
    var list = h.kind === "sash" ? "sashes" : (h.list || ""), id = h.id, i = idx(list, id), o = i >= 0 ? S[list][i] : null;
    if (list === "below"){ stairGo(h, -1); return; }   /* CAD-736：2階で下りていく段（記録は下の階の物なので直さない） */
    if (!o && window.UBD734 && /:in$/.test(String(id || ""))){ var uz = UBD734.zoneById(String(id).replace(/:in$/, "")); if (uz){ try { RITTAI.mark(h, 300, 300); } catch(e){} ubBand(uz); return; } }   /* CAD-734：浴室の入口（ユニットバスのドア）を触った時 */
    if (!o){ say("この物は、ここでは直せません"); return; }
    try { if (RITTAI.select) RITTAI.select(h); else RITTAI.mark(h, 300, 300); } catch(e){}   /* CAD-910（Fable）：触った窓・物を、触った人の色の枠で囲む（一緒に歩く相手にも同じ物が出る） */
    if (list === "sashes"){
      var ty = ""; try { ty = typeOf(o); } catch(e){}
      var B = [];
      if (ty === "door" || ty === "closet"){ B.push(["吊元", function(){ edit(function(){ o.flip = (o.flip || 0) ^ 2; }, "吊元を替えました"); }]); B.push(["開き勝手", function(){ edit(function(){ o.flip = (o.flip || 0) ^ 1; }, "開く向きを替えました"); }]); }
      if (ty === "hiki") B.push(["戸袋の側", function(){ edit(function(){ o.flip = (o.flip || 0) ^ 2; }, "戸袋の側を替えました"); }]);
      if (window.KATA734 && KATA734.ok(o)){ B.push(["扉の走る面", function(){ edit(function(){ o.flip = (o.flip || 0) ^ 1; }, "扉の走る面を替えました（反対側の面にはスイッチ・コンセントを付けられます）"); }]); if (o.frame !== "outset") B.push(["戸袋の形", function(){ var m = ""; edit(function(){ m = KATA734.toggle(o); }); say(m); }]); }   /* CAD-735 */
      if ((ty === "door" || ty === "hiki") && window.doorRec752){ var wo752 = window.doorWarnObj752 ? doorWarnObj752(o) : null, r752 = ty === "door" ? doorRec752(o) : null, fx752 = wo752 && wo752.fix != null ? wo752.fix : (r752 != null && ((+o.flip || 0) & 3) !== r752 ? (((+o.flip || 0) & ~3) | r752) : null); if (fx752 != null) B.unshift(["おすすめの向き", function(){ edit(function(){ o.flip = fx752; }, "おすすめの向きにしました"); }]); }   /* CAD-752/754：立体でも・片引き戸も */
      B.push(["大きさ", function(){ try { KAKU3.sashSize(idx("sashes", id)); } catch(e){} watchSync(); }]);
      B.push(["種類", function(){ var j = idx("sashes", id), so = S.sashes[j]; if (!so || !KAKU2.choose) return; KAKU2.choose({ where: so.host && so.host.t === "e" ? "ext" : "part", room: "", replace: j, done: function(){ after(); } }); }]);
      if (window.KS1213 && KS1213.isMado(o)){ B.push(["窓枠：" + (o.waku1135 === "cloth" ? "クロス巻き" : "あり"), function(){ edit(function(){ if (o.waku1135 === "cloth") delete o.waku1135; else o.waku1135 = "cloth"; }, o.waku1135 === "cloth" ? "この窓は窓枠ありにしました" : "この窓はクロス巻き（3方クロス・下はカウンター）にしました"); }]);   /* CAD-1136：窓ごとに 窓枠あり／クロス巻き（CAD-1213：物の帯の方に書いてあって、窓では一度も出ていなかったのを、窓の帯へ） */
        if (o.waku1135 !== "cloth") B.push(["窓枠の種類", function(){ closeBand(); KS1213.open("madowaku", function(){ try { RITTAI.sync(); } catch(e){} }); }]); }   /* CAD-1213 */
      if (window.CAT705 && CAT705.groupOf(o)) B.push(["色・カタログ", function(){ try { CAT705.open(idx("sashes", id)); } catch(e){} watchSync(); }]);   /* CAD-930：色もここで（カタログの実際の色だけ）*/
      if (window.RITTAI && typeof RITTAI.adjust === "function") B.splice(Math.max(0, B.length - 1), 0, ["動かす", function(){ closeBand(); RITTAI.adjust({ list: "sashes", id: id, name: nm(list, o) }, function(r){ if (!r || !r.moved) return; if (r.samePlace === false || r.du == null){ say("ドア・窓は、同じ壁の上で動かします"); return; } var q = moveSash753(o, Math.round(r.du)); if (q && q.ok === false && q.why) say("動かせません：" + q.why); else if (typeof r.dz === "number" && r.dz && o.sill != null){ edit(function(){ o.sill = Math.max(0, Math.round(o.sill + r.dz)); }); } after("動かしました（戻すで戻せます）"); }); }]);   /* CAD-755 */
      if (window.SAME1047) B.push(["同じ物", function(){ var j = idx("sashes", id), sp = SAME1047.hold("sashes", j >= 0 ? S.sashes[j] : o); if (sp){ closeBand(); hold(sp); } }]);   /* CAD-1047 */
      if (window.MT1045) B.push([o.memo1045 ? "メモ✎" : "メモ", function(){ MT1045.memo(o, nm(list, o), function(v){ var j = idx("sashes", id), oo = j >= 0 ? S.sashes[j] : o; edit(function(){ if (v) oo.memo1045 = v; else delete oo.memo1045; }, v ? "メモを残しました（決まった事の一覧にも出ます）" : "メモを消しました"); }); }]);   /* CAD-1045：声でメモ */
      B.push(["消す", function(){ del("sashes", id); }, 1]);
      if (auto === "move"){ var m911 = B.filter(function(x){ return x[0] === "動かす"; })[0]; if (m911) m911[1](); return; }   /* CAD-911 */
      bandFor(nm(list, o), B);
      try { adjRow753(h, "sashes", o); } catch(e){ try { console.warn("CAD-753", e); } catch(x){} }
      try { var w752 = ((ty === "door" || ty === "hiki") && window.doorWarn752) ? doorWarn752(o) : ""; if (w752 && band){ var wd = mk("div", "font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px", "⚠ " + w752); band.insertBefore(wd, band.children[1] || null); } } catch(e){}
      if (ty === "chigai" && band) try { var n71 = mk("div", "font-size:12.5px;line-height:1.45;color:var(--sub,#5B6673);font-weight:700;padding:2px 2px 0", "引違い戸は2枚とも動くので、吊元・戸袋はありません。片引き戸にするなら［種類］から"); band.insertBefore(n71, band.children[1] || null); } catch(e){}   /* CAD-1071 */
      return;
    }
    var B2 = [];
    if (list === "tenken" && o.k === "kitchen") B2.push(["形・商品", function(){ colBand929("キッチンの形", [["", "壁付け（I型・L型）"], ["peni", "対面（ペニンシュラ）"], ["island", "アイランド"]], o.kf || "", function(k){   /* CAD-931：形を決めたら、その形の実際の商品（カタログのプラン）へ。閉じれば形だけ（商品はあとで） */
      edit(function(){ if (k) o.kf = k; else delete o.kf; if (o.cat705 && window.CAT705){ /* 違う形の商品は外す */ var pn = ""; try { pn = String(o.cat705.label || ""); } catch(e){} if (((/アイランド/.test(pn) ? "island" : /ペニンシュラ|対面/.test(pn) ? "peni" : "")) !== (k || "")) delete o.cat705; } }, "形を「" + ({ "": "壁付け", peni: "対面", island: "アイランド" })[k || ""] + "」にしました。続けて商品を選べます（閉じれば形だけ・商品はあとで）");
      if (window.CAT705 && CAT705.openKitchen) CAT705.openKitchen(o, k || "", function(sa, kf){ edit(function(){ if (kf) sa.kf = kf; else delete sa.kf; }, "キッチンを「" + (sa.cat705 ? sa.cat705.label : "") + "」にしました（見積は定価×掛率）"); });
    }); }]);   /* CAD-929/931 */
    var EQ1043 = { wc: "toilet", bath: "ub", senmen: "senmen", tearai: "tearai" }, ek1043 = list === "tenken" ? EQ1043[o.k] : null;
    if (ek1043 && window.CAT705 && CAT705.openEq) B2.push(["商品・色", function(){   /* CAD-1121：リフォームでも出す（前は増築・新築だけ。翔伍 12/15「ユニットバスの詳細設定できないやん」） */   /* CAD-1043：トイレ・浴室・洗面・手洗いも、その物からカタログの商品へ（キッチンと同じ） */
      closeBand(); if (ek1043 === "ub"){ try { var z43 = (S.zones || []).filter(function(z){ return z.k === "ub" && o.x > Math.min(z.x0, z.x1) && o.x < Math.max(z.x0, z.x1) && o.y > Math.min(z.y0, z.y1) && o.y < Math.max(z.y0, z.y1); })[0]; if (z43){ var w43 = Math.abs(z43.x1 - z43.x0), h43 = Math.abs(z43.y1 - z43.y0), lo43 = Math.min(w43, h43), hi43 = Math.max(w43, h43); o.ubSize = lo43 < 1500 ? "1216" : hi43 >= 2000 ? "1620" : "1616"; } } catch(e){} }
      CAT705.openEq(o, ek1043, function(sa){ edit(function(){}, "「" + (sa.cat705 ? sa.cat705.label : "") + "」にしました（見積は定価×掛率）"); }); }]);
    if (list === "tenken" && (o.k === "makura" || o.k === "chudan")){   /* CAD-1044：壁いっぱい／壁の無い端の納め */
      B2.push(["壁いっぱい", function(){ var w44 = 0; edit(function(){ var j = idx(list, id), oo = j >= 0 ? S[list][j] : o; oo.w = 99999; try { if (typeof tkFit830 === "function") tkFit830(oo, true); } catch(e){} w44 = oo.w; }, null); say("壁いっぱい（幅 " + (w44 || 0).toLocaleString("ja-JP") + "mm）にしました（ドア・開口はよけます）"); }]);
      if (window.CAT705 && CAT705.openEq) B2.push(["作り方", function(){ var set40 = !!(o.cat705 && o.cat705.grp === "収納部材");   /* CAD-1140（翔伍 12/15）：自分で作る（集成材）／メーカーのセット品 */
        colBand929(set40 ? "今：" + o.cat705.label : "作り方（見積が変わります）", [["self", "自分で作る（集成材の棚板＋棚受け）"], ["set", set40 ? "メーカーのセット品（選び直す）" : "メーカーのセット品を選ぶ"]], set40 ? "set" : "self", function(k){
          if (k === "self"){ edit(function(){ var j = idx(list, id), oo = j >= 0 ? S[list][j] : o; delete oo.cat705; }, "「自分で作る（集成材の棚板＋棚受け）」にしました"); return; }
          closeBand(); CAT705.openEq(o, o.k, function(sa){ edit(function(){}, "「" + (sa.cat705 ? sa.cat705.label : "") + "」にしました（見積は定価×掛率＋取付手間）"); }); }); }]);
      if (o.k === "makura") B2.push(["ハンガーパイプ", function(){ colBand929("ハンガーパイプ（付け方で金物と下地が変わります）", [["none", "付けない"], ["shita", "棚の下に付ける（棚板にブラケット）"], ["kabe", "壁に付ける（両端にソケット・裏に下地合板）"]], o.hp1118 || "none", function(k){   /* CAD-1118 */
        edit(function(){ var j = idx(list, id), oo = j >= 0 ? S[list][j] : o; if (k === "none") delete oo.hp1118; else oo.hp1118 = k; }, k === "none" ? "ハンガーパイプを外しました" : "ハンガーパイプを「" + ({ shita: "棚の下に付ける", kabe: "壁に付ける" })[k] + "」にしました（パイプ・金物・下地が見積に入ります）"); }); }]);
      var se44 = []; try { se44 = (window.shelfEnds1044 && shelfEnds1044(o)) || []; } catch(e){}
      if (se44[0] || se44[1]) B2.push(["端の納め", function(){ colBand929("壁の無い端の納め", [["plate", "専用エンド板（壁に打ち付け）"], ["sode", "袖壁（床から天井まで造作）"], ["tare", "垂れ壁（天井から棚の下まで）"]], o.se === "sode" || o.se === "tare" ? o.se : "plate", function(k){
        edit(function(){ var j = idx(list, id); (j >= 0 ? S[list][j] : o).se = k; }, "端を「" + ({ plate: "専用エンド板", sode: "袖壁", tare: "垂れ壁" })[k] + "」にしました（見積も変わります）"); }); }]);
    }
    if (list === "tenken" && o.k === "counter") B2.push(["端の納め", function(){ colBand929("カウンターの端（壁に当たる所）", [["face", "壁の面まで（ボードの後に付ける）"], ["emb", "壁に埋め込む（ボードの前に付ける・柱の面まで）"]], o.emb ? "emb" : "face", function(k){   /* CAD-1065 */
      edit(function(){ var j = idx(list, id); (j >= 0 ? S[list][j] : o).emb = k === "emb" ? 1 : 0; }, k === "emb" ? "壁に埋め込む（柱の面まで・見積も長くなります）にしました" : "壁の面まで（内々）にしました"); }); }]);
    if (list === "tenken" && o.k === "geta") B2.push(["形", function(){ colBand929("下駄箱の形", [["I", "まっすぐ（箱ひとつ）"], ["2", "二の字（下と上の箱）"], ["K", "コの字（片側が背高）"]], o.gs === "2" || o.gs === "K" ? o.gs : "I", function(k){   /* CAD-1043（翔伍 12/09「下駄箱種類ないん？」）：図面の［形］（CAD-545）と同じ3つ。見積も同じ形で出る */
      edit(function(){ var j = idx(list, id); (j >= 0 ? S[list][j] : o).gs = k; }, "下駄箱を「" + ({ I: "まっすぐ", 2: "二の字", K: "コの字" })[k] + "」にしました（見積も変わります）"); }); }]);
    if (o.k === "stair" && window.__st395 && __st395.open) B2.push(["形", function(){ try { __st395.open(o, null, false); } catch(e){} watchSync(); }]);   /* CAD-749 */
    if (o.k === "stair" && window.KS1213) B2.push(["種類・色", function(){ closeBand(); KS1213.open("kaidan", function(){ try { RITTAI.sync(); } catch(e){} }); }]);   /* CAD-1213：階段の商品（メーカー → シリーズ → 色） */
    if (o.k === "stair" && window.UB976) try { UB976.band(o, B2, edit, function(){ pick(h); }); } catch(e){}   /* CAD-976：階段下を物入に・扉の場所 */
    if (list === "tenken" && o.dir != null || list === "tenken") B2.push(["回す", function(){ edit(function(){ o.dir = ({ n: "e", e: "s", s: "w", w: "n" })[o.dir] || "e"; try { moveTenken(o, 0, 0); } catch(e){} }, "向きを替えました（押すたびに90°）"); }]);
    B2.push(["動かす", function(){
      if (window.RITTAI && typeof RITTAI.adjust === "function"){   /* CAD-755：動かし方は1つ（Fable の「印を指で引っ張る」道具。翔伍 0:05「あちこち動かし方ちがうのはやめて」） */
        closeBand(); RITTAI.adjust({ list: list, id: id, name: nm(list, o) }, function(r){ if (!r || !r.moved) return; r.fromAdjust = 1; moving = { list: list, id: id }; moveTo(r); }); return;
      }
      moving = { list: list, id: id }; bandFor(nm(list, o) + "：動かす先をタップ", [["やめる", function(){ moving = null; closeBand(); }, 1]]); }]);
    if (window.RITTAI && typeof RITTAI.rect === "function" && ((list === "fx" && o.len > 0 && o.hgt > 0) || (list === "tatami" && o.part))) B2.push(["大きさ", function(){ closeBand(); RITTAI.rect({ edit: { list: list, id: id }, name: nm(list, o) }, function(r){ if (!r) return;   /* CAD-758：置いた後の大きさも同じ「引っ張って決める」手つきで */
      edit(function(){ if (list === "fx"){ o.u = Math.round(r.u0); o.len = Math.round(r.w); o.z = Math.round(r.z0); o.hgt = Math.round(r.h); } else { var R5 = function(v){ return Math.round(v / 5) * 5; }; o.x0 = R5(r.x0); o.y0 = R5(r.y0); o.x1 = R5(r.x1); o.y1 = R5(r.y1); } }, "大きさを直しました（戻すで戻せます）"); }); }]);
    if (list === "fx" && o.k === "kpanel") B2.push(["継ぎ目：" + (o.kpj === "caulk" ? "コーキング" : "ジョイナー"), function(){ edit(function(){ o.kpj = o.kpj === "caulk" ? "mikiri" : "caulk"; }, "キッチンパネルの継ぎ目を" + (o.kpj === "caulk" ? "ジョイナー（見切り）" : "コーキング") + "にしました"); }]);   /* CAD-1132 */
    if (list === "tenken" && o.w > 0) B2.push(["大きさ", function(){ if (typeof openPad !== "function") return; openPad({ title: "幅（mm）", unit: "mm", value: o.w, done: function(w){ if (!w) return; var d0 = o.d || o.w; openPad({ title: "奥行（mm）", unit: "mm", value: d0, done: function(d){ edit(function(){ o.w = Math.round(w); if (d) o.d = Math.round(d); try { moveTenken(o, 0, 0); } catch(e){} }, "大きさを変えました"); } }); } }); }]);
    if (o.k === "stair" && typeof S !== "undefined" && Array.isArray(S.fl) && S.fl.length > (S.fi || 0) + 1) B2.unshift([(S.fi || 0) + 2 + "階へ", function(){ stairGo(h, 1); }]);   /* CAD-736 */
    if (o.k === "bath" && window.UBD734){ var uz2 = UBD734.zoneOf(o); if (uz2) B2.push(["入口（ドア）", function(){ ubBand(uz2); }]); }   /* CAD-734 */
    var ek1146 = list === "lights" && (o.act || "new") !== "remove" ? ({ down: "ltdown", ceil: "ltceil" })[o.k] : list === "fx" ? ({ rod: "rod", rail: "tesuri", mirror: "mirror", paper: "paper", towel: "towel", hanger: "hanger" })[o.k] : list === "tenken" ? ({ senpan: "senpan", yukashu: "yukashu", yukaten: "yukaten", floor: "yukaten", geta: "geta" })[o.k] : null;   /* CAD-1147 */   /* CAD-1146：照明・カーテンレール・手すりもカタログの品から */
    if (ek1146 && window.CAT705 && CAT705.openEq){ B2.push([o.cat705 ? "商品✓" : "商品", function(){ closeBand(); CAT705.openEq(o, ek1146, function(sa){ edit(function(){}, "「" + (sa.cat705 ? sa.cat705.label : "") + "」にしました（見積は商品＋取付）"); }); }]);
      if (o.cat705) B2.push(["商品を外す", function(){ edit(function(){ delete o.cat705; }, "商品を外しました（見積は単価表の材工に戻ります）"); }]); }
    if (list === "fx" && (o.k === "aircon" || o.k === "doorphone") && window.CAT705 && CAT705.openEq) B2.push([o.cat705 ? "機種✓" : "機種", function(){ closeBand();   /* CAD-1144：エアコン・テレビドアホンもカタログ（ネット価格）の機種から */
      CAT705.openEq(o, o.k, function(sa){ edit(function(){}, "「" + (sa.cat705 ? sa.cat705.label : "") + "」にしました（見積は商品＋取付工事）"); }); }]);
    if (list === "fx" && (o.k === "aircon" || o.k === "doorphone") && o.cat705) B2.push(["機種を外す", function(){ edit(function(){ delete o.cat705; }, "機種を外しました（見積は単価表の「" + (o.k === "aircon" ? "エアコン本体（標準取付込み）" : "テレビドアホン（材工）") + "」に戻ります）"); }]);
    if (list === "fx" && window.SW1074 && SW1074.ok(o)) B2.push([o.cat705 ? "商品・色✓" : "商品・色", function(){ closeBand(); SW1074.pick(o, function(){ edit(function(){}, null); }); }]);   /* CAD-1074：スイッチ・コンセントもカタログの実際の商品から */
    if (window.SAME1047 && /^(tenken|fx|lights)$/.test(list) && o.k !== "stair") B2.push(["同じ物", function(){ var j = idx(list, id), sp = SAME1047.hold(list, j >= 0 ? S[list][j] : o); if (sp){ closeBand(); hold(sp); } }]);   /* CAD-1047 */
    if (window.MT1045) B2.push([o.memo1045 ? "メモ✎" : "メモ", function(){ MT1045.memo(o, nm(list, o), function(v){ var j = idx(list, id), oo = j >= 0 ? S[list][j] : o; edit(function(){ if (v) oo.memo1045 = v; else delete oo.memo1045; }, v ? "メモを残しました（決まった事の一覧にも出ます）" : "メモを消しました"); }); }]);   /* CAD-1045：声でメモ */
    B2.push(["消す", function(){ del(list, id); }, 1]);
    if (auto === "move"){ var n911 = B2.filter(function(x){ return x[0] === "動かす"; })[0]; if (n911) n911[1](); return; }   /* CAD-911 */
    bandFor(nm(list, o), B2);
    try { if (o.k !== "stair") adjRow753(h, list, o); } catch(e){ try { console.warn("CAD-753", e); } catch(x){} }
    if (o.k === "stair" && window.stairWarn748 && band){ var W749 = stairWarn748(o); if (W749.length){ var wd = document.createElement("div"); wd.innerHTML = stairWarnHtml748(W749); band.insertBefore(wd.firstChild, band.children[1] || null); } }   /* CAD-749 */
  }
  /* ---------- CAD-753：立体で物を選んだ時の矢印と寸法（翔伍の頼み 23:28：ドアを選んだら矢印も出して位置をずらせる、置く物すべて、寸法でも）----------
     矢印は「画面で見た向き」に動く（RITTAI.viewAxes があれば使う。無ければ RITTAI.screen で向きを出す）。1回 10mm（平面図の微調整と同じ）。
     寸法は「画面の左の端から」「床から」（壁の物・ドア・窓）、「図面の左の壁から」「図面の上の壁から」（床・天井の物）。置けない所は理由を出して止める。ずらしても帯は閉じない */
  var STEP753 = 10;
  function scr753(x, y, hh){ try { return RITTAI.screen(x, y, hh || 0); } catch(e){ return null; } }
  function wallRight753(h, a, ux, uy, u0, hh){
    try { if (RITTAI.viewAxes){ var va = RITTAI.viewAxes(h); if (va && (va.right === 1 || va.right === -1)) return va.right; } } catch(e){}
    var p0 = scr753(a[0] + ux * u0, a[1] + uy * u0, hh), p1 = scr753(a[0] + ux * (u0 + 300), a[1] + uy * (u0 + 300), hh);
    return (p0 && p1 && p1.x < p0.x) ? -1 : 1;
  }
  function floorAxes753(h, x, y, hh){
    try { if (RITTAI.viewAxes){ var va = RITTAI.viewAxes(h); if (va && va.right && va.away) return { r: va.right, a: va.away }; } } catch(e){}
    var c = scr753(x, y, hh), ex = scr753(x + 300, y, hh), ey = scr753(x, y + 300, hh); if (!c || !ex || !ey) return { r: [1, 0], a: [0, -1] };
    var dxE = ex.x - c.x, dxS = ey.x - c.x, r = Math.abs(dxE) >= Math.abs(dxS) ? [dxE >= 0 ? 1 : -1, 0] : [0, dxS >= 0 ? 1 : -1];
    var aw = r[0] ? [0, (ey.y - c.y) < 0 ? 1 : -1] : [(ex.y - c.y) < 0 ? 1 : -1, 0];
    return { r: r, a: aw };
  }
  function moveSash753(o, du){
    if (!o.host || typeof hostSeg !== "function") return { ok: false };
    var sg = hostSeg(o.host); if (!sg) return { ok: false }; var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]);
    var np = Math.max(0, Math.min(L - o.w, Math.round((+o.pos || 0) + du)));
    if (np === Math.round(+o.pos || 0)) return { ok: false, why: "壁の端です" };
    var same = function(a, b){ return a && b && a.t === b.t && a.i === b.i; };
    var hit = (S.sashes || []).some(function(q){ return q !== o && q.drawn && same(q.host, o.host) && np < q.pos + q.w && np + o.w > q.pos; });
    if (hit) return { ok: false, why: "隣のドア・窓に重なります" };
    var p0 = o.pos; try { pushUndo(); o.pos = np; save(); } catch(e){ return { ok: false }; }
    try { if (window.KAKU2 && KAKU2.clashOf && o.nid){ var cl = KAKU2.clashOf(o.nid); if (cl){ o.pos = p0; save(); return { ok: false, why: KAKU2.clashMsg ? KAKU2.clashMsg(cl) : "ここには動かせません" }; } } } catch(e){}
    return { ok: true };
  }
  function adjRow753(h, list, o){
    if (!band || !o) return;
    var tool755 = !!(window.RITTAI && typeof RITTAI.adjust === "function");   /* CAD-755：道具があっても、十字（CAD-847）は出す。数字の札は道具の帯の方だけ */
    try { var s847 = +localStorage.getItem("k847step"); STEP753 = [10, 91, 455].indexOf(s847) >= 0 ? s847 : 10; } catch(e){}
    var K3 = window.KAKU3 && KAKU3.adj, kind = list === "fx" ? "fx" : list === "tenken" ? "k" : list === "lights" ? "lt" : list === "sashes" ? "sa" : null; if (!kind) return;
    var row = mk("div", "display:flex;flex-wrap:wrap;gap:6px;align-items:center;width:100%");
    var SB = "flex:0 0 44px;min-height:44px;padding:0;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:15px;font-weight:800;color:var(--ink,#18202A)";
    var WB = "flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:12.5px;font-weight:800;color:var(--ink,#18202A);line-height:1.15";
    var res = function(r, msg){ if (r && r.ok === false && r.why) say("動かせません：" + r.why); else if (r && r.ok !== false && msg) {} after(); setTimeout(function(){ try { pick(h); } catch(e){} }, 30); };
    var pad = function(title, sub, v, done){ if (typeof openPad !== "function") return; openPad({ title: title, sub: sub, unit: "mm", value: Math.round(v), done: function(x){ if (x != null && x >= 0) done(Math.round(x)); } }); watchSync(); };
    var PAD = document.createElement("div"); PAD.className = "p847pad"; var SL = {};   /* CAD-847：平面図と同じ十字（▲▼＝高さ・奥、◀▶＝画面の左右） */
    [["", ""], ["▲", ""], ["", ""], ["◀", ""], ["c", ""], ["▶", ""], ["", ""], ["▼", ""], ["", ""]].forEach(function(a){ if (!a[0]){ PAD.appendChild(document.createElement("span")); return; }
      var b = document.createElement("button"); b.type = "button"; if (a[0] === "c"){ b.className = "c"; b.innerHTML = STEP753 + "<br>mm"; b.onclick = function(){ STEP753 = STEP753 === 10 ? 91 : STEP753 === 91 ? 455 : 10; try { localStorage.setItem("k847step", STEP753); } catch(e){} b.innerHTML = STEP753 + "<br>mm"; say("1回に " + STEP753 + "mm ずつ動きます"); }; }
      else { b.textContent = a[0]; b.className = "off"; b.onclick = function(){ say(kind === "fx" ? "壁に付いている物は、壁に沿って（◀▶）と高さ（▲▼）だけ動きます" : "ドア・窓は壁に沿って（◀▶）だけ動きます"); }; SL[a[0]] = b; }
      PAD.appendChild(b); });
    var vbtn = function(lab, val, fn){   /* CAD-1168（翔伍 12/16「寸法がわからない」）：道具があっても、十字の横にいつも寸法を出す */ var b = mk("button", WB); b.type = "button"; b.innerHTML = "<span style='display:block;font-size:10.5px;font-weight:700;color:var(--sub,#5B6673)'>" + lab + "</span>" + Math.round(val).toLocaleString("ja-JP"); b.onclick = fn; row.appendChild(b); };
    var arr = function(t, fn){ var b = SL[t]; if (!b) return; b.className = ""; b.onclick = fn; };
    var mid71 = function(fn){ var b = mk("button", WB + ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)"); b.type = "button"; b.innerHTML = "<span style='display:block;font-size:10.5px;font-weight:700'>一発で</span>部屋の芯へ"; b.onclick = fn; row.appendChild(b); };   /* CAD-1171（翔伍「部屋の芯に一発でおけるボタンがほしい」） */
    if (kind === "sa"){
      var sg = (typeof hostSeg === "function" && o.host) ? hostSeg(o.host) : null; if (!sg) return;
      var L = Math.hypot(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]), ux = (sg[1][0] - sg[0][0]) / L, uy = (sg[1][1] - sg[0][1]) / L, rt = wallRight753(h, sg[0], ux, uy, (+o.pos || 0) + o.w / 2, 1000);
      var left = rt > 0 ? +o.pos : L - o.pos - o.w;
      vbtn("画面の左の端から", left, function(){ pad("画面の左の端から（mm）", "壁の端からドア・窓の端まで", left, function(v){ var np = rt > 0 ? v : L - v - o.w; res(moveSash753(o, np - (+o.pos || 0))); }); });
      if (K3 && K3.sashMid) mid71(function(){ var np = K3.sashMid(o); if (np == null){ say("この部屋の壁の端が分からないので、芯が出せません"); return; } if (Math.abs(np - (+o.pos || 0)) < 1){ say("もう部屋の芯です"); return; } res(moveSash753(o, np - (+o.pos || 0))); });
      arr("◀", function(){ res(moveSash753(o, -STEP753 * rt)); }); arr("▶", function(){ res(moveSash753(o, STEP753 * rt)); });
    } else if (kind === "fx"){
      var A2 = K3 && K3.info("fx", o); if (!A2) return;
      var w = A2.w, rt2 = wallRight753(h, w.a, w.ux, w.uy, A2.u + A2.len / 2, A2.z != null ? A2.z : 1000), lf = rt2 > 0 ? A2.u : w.len - A2.u - A2.len;
      vbtn("画面の左の端から", lf, function(){ pad("画面の左の端から（mm）", "壁の端から物まで（仕上がった壁の内側の目安）", lf, function(v){ var nu = rt2 > 0 ? v : w.len - v - A2.len; res(K3.moveU("fx", o, nu - A2.u)); }); });
      if (A2.z != null) vbtn("床から", A2.z, function(){ pad("床から（mm）", "床から物の真ん中まで", A2.z, function(v){ res(K3.set("fx", o, "z", v)); }); });
      arr("◀", function(){ res(K3.moveU("fx", o, -STEP753 * rt2)); }); arr("▶", function(){ res(K3.moveU("fx", o, STEP753 * rt2)); });
      if (A2.z != null){ arr("▲", function(){ res(K3.moveZ("fx", o, STEP753)); }); arr("▼", function(){ res(K3.moveZ("fx", o, -STEP753)); }); }
    } else {
      var A3 = K3 && K3.info(kind, o), ax = floorAxes753(h, o.x, o.y, kind === "lt" ? 2300 : 0);
      if (A3 && A3.left != null) vbtn("図面の左の壁から", A3.left, function(){ pad("図面の左の壁から（mm）", "", A3.left, function(v){ res(K3.set(kind, o, "left", v)); }); });
      if (A3 && A3.top != null) vbtn("図面の上の壁から", A3.top, function(){ pad("図面の上の壁から（mm）", "", A3.top, function(v){ res(K3.set(kind, o, "top", v)); }); });
      if (kind === "lt" && o.k !== "rail" && K3 && K3.arrangePick){ var ab72 = mk("button", WB + ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)"); ab72.type = "button"; ab72.innerHTML = "<span style='display:block;font-size:10.5px;font-weight:700'>等間隔に</span>並べる"; row.appendChild(ab72);   /* CAD-1172 */
        ab72.onclick = function(){ var bx = mk("div", "display:flex;flex-wrap:wrap;gap:6px;width:100%;padding:8px;border-radius:12px;background:#F3F7FC;border:1px solid var(--line,#DCE3EB)"); wrap.parentNode.insertBefore(bx, wrap); wrap.style.display = "none";
          K3.arrangePick(bx, kind, o, function(r){ bx.remove(); wrap.style.display = ""; if (!r) return; if (r.ok === false){ say(r.why); return; } say(r.n + "灯を等間隔に並べました（" + r.cols + "×" + r.rows + "・戻すで戻せます）"); res(r); }); }; }
      if (K3 && K3.mid && o.k !== "stair" && o.k !== "pillar" && o.k !== "dansa") mid71(function(){ var r = K3.mid(kind, o); res(r); });
      var mv = function(v){ return function(){ res(K3 ? K3.nudge(kind, o, v[0] * STEP753, v[1] * STEP753) : null); }; };
      arr("◀", mv([-ax.r[0], -ax.r[1]])); arr("▲", mv([ax.a[0], ax.a[1]])); arr("▼", mv([-ax.a[0], -ax.a[1]])); arr("▶", mv(ax.r));
    }
    var wrap = mk("div", "display:flex;gap:8px;align-items:flex-end;justify-content:space-between;width:100%"); band.appendChild(mk("div", "width:100%;font-size:13px;font-weight:900;color:#1F6FB5;margin:2px 0 4px", "👆 選んだ物は、指で押さえたまま滑らせると動きます（細かくは右の十字で）"));   /* CAD-1022（翔伍「スライドさせて動かせる説明ないと絶対わからない」） */
    if (row.childNodes.length){ row.style.flex = "1 1 auto"; wrap.appendChild(row); } else wrap.appendChild(mk("div", "flex:1 1 auto", ""));
    var pw = mk("div", ""); pw.appendChild(PAD); wrap.appendChild(pw); band.appendChild(wrap);
  }
  /* CAD-736：階段で上の階・下の階へ（Fable の RITTAI.stairs の立つ場所へ）。dir 1＝上へ／-1＝下へ */
  function stairGo(h, dir){
    var fi = (typeof S !== "undefined" && S.fi) || 0, to = fi + dir;
    if (dir < 0 && !(to >= 0)){ say("下の階がありません"); return; }
    var go = function(){
      var key = dir > 0 ? null : "t:" + h.id, sid = dir > 0 ? h.id : null, s0 = null;
      try { (RITTAI.stairs() || []).forEach(function(q){ if ((key && q.key === key) || (sid && q.id === sid && !q.below)) s0 = q; }); } catch(e){}
      closeBand();
      try { flSwitch(to); } catch(e){ say("階を替えられませんでした"); return; }
      try { RITTAI.sync(); } catch(e){}
      setTimeout(function(){ try { s0 = s0 || null; var st2 = null; (RITTAI.stairs() || []).forEach(function(q){ if (s0 && q.id === s0.id) st2 = q; }); var c = st2 ? (dir > 0 ? st2.top : st2.foot) : (s0 ? (dir > 0 ? s0.top : s0.foot) : null); if (c) RITTAI.cam(c); } catch(e){} say((to + 1) + "階へ移りました"); }, 120);
    };
    if (dir < 0){ bandFor("階段（下り）", [[(to + 1) + "階へ", go]]); return; }
    go();
  }
  /* CAD-734：浴室の入口の帯（形・ずらす・辺・幅・消す）。押すたびに帯を書き直す */
  function ubBand(z){ var again = function(){ after(); ubBand(z); }, lb = UBD734.label(z), m = lb.match(/^(.*?)<span[^>]*>(.*)<\/span>$/); bandFor(m ? m[1] : lb, UBD734.acts(z, again)); if (m && band){ var w = mk("div", "font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px", m[2]); band.insertBefore(w, band.children[1] || null); } }   /* CAD-745：壁の無い辺の時は理由を赤で */
  function moveTo(h){
    var mv = moving; moving = null; var i = idx(mv.list, mv.id), o = i >= 0 ? S[mv.list][i] : null; if (!o){ closeBand(); return; }
    if (mv.list === "fx"){
      if (h.kind !== "wall"){ say("壁をタップしてください"); moving = mv; return; }
      var w0 = null; try { w0 = (MADO.read().walls || []).filter(function(q){ return q.id === h.wall; })[0]; } catch(e){}
      if (!w0){ say("その壁には動かせません"); return; }
      var bk = { w: o.w, u: o.u, sd: o.sd, z: o.z };
      edit(function(){ o.w = w0.t === "e" ? w0.i : w0.key; o.u = Math.round(h.u); if (w0.t === "p") o.sd = h.side < 0 ? -1 : 1; else delete o.sd; if (h.fromAdjust && typeof h.z === "number" && typeof o.z === "number") o.z = Math.round(h.z); }, "動かしました（戻すで戻せます）");   /* CAD-755：h.side が −1 の時も 1 になって壁の裏に付いていた（Fable の指摘） */
      try { var cl734 = KAKU2.clashOf && KAKU2.clashOf(o.nid); if (cl734){ o.w = bk.w; o.u = bk.u; if (bk.z != null) o.z = bk.z; if (bk.sd == null) delete o.sd; else o.sd = bk.sd; try { undoStack.pop(); } catch(x){} save(); after(KAKU2.clashMsg ? KAKU2.clashMsg(cl734) : "ドア・窓がある所には動かせません"); } } catch(e){}   /* CAD-724 */
    } else {
      if (h.kind === "wall"){ say("床か天井をタップしてください"); moving = mv; return; }
      edit(function(){ if (mv.list === "tenken"){ try { moveTenken(o, Math.round(h.x - o.x), Math.round(h.y - o.y)); } catch(e){ o.x = Math.round(h.x); o.y = Math.round(h.y); } } else { o.x = Math.round(h.x); o.y = Math.round(h.y); } }, "動かしました（戻すで戻せます）");
    }
    closeBand();
  }
  function watchSync(){ want3d = true; }
  function icon1173(sp){ try { return (window.KOHO && KOHO.specIcon) ? KOHO.specIcon(sp) : ""; } catch(e){ return ""; } }   /* CAD-1173：持っている物の絵（平面図の道具と同じ） */
  function hold(sp){
    showBand(function(b){
      var t = mk("div", "display:flex;gap:6px;align-items:center");
      try { if (window.PEN1048 && PEN1048.holdArt) t.appendChild(PEN1048.holdArt(sp.label, icon1173(sp), window.KOHO && KOHO.specScale ? KOHO.specScale(sp) : 1, window.KOHO && KOHO.heldKey ? KOHO.heldKey(sp) : "")); } catch(e){}   /* CAD-1169：何を持っているか、手の絵で */
      t.appendChild(mk("div", "flex:1 1 auto;min-width:0;font-size:13px;font-weight:800;color:var(--ink,#18202A);overflow:hidden;text-overflow:ellipsis;white-space:nowrap", sp.label + (sp.put ? "：置きたい所をタップで続けて置く" : "：壁をタップで続けて付く")));
      btn(t, "終わり", GRY, function(){ try { KAKU2.off(); } catch(e){} closeBand(); }); b.appendChild(t);
    });
  }
  window.addEventListener("mado-change", function(){ if (!want3d) return; want3d = false; setTimeout(function(){ try { if (RITTAI.isOpen()){ RITTAI.sync(); var sp = KAKU2.state().tool === "put" ? KAKU2.spec() : null; if (sp && !sp.put) hold(sp); } } catch(e){} }, 60); });
  window.TOUCH707 = { v: 1, _hit: function(h){ return onHit(h, "tap"); }, start: start, stop: stop, isOn: function(){ return on; }, last: function(){ return last; }, put: put, ptOf: ptOf };
})();
