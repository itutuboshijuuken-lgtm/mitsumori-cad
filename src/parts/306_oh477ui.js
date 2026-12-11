
/* CAD-477（Opus）：この階の外周を、四角を足す（はね出し）・引っ込める で変える。1階と2階で別の外周にできる。
   上・右・下・左のどの辺に、出幅いくつ、端から何mm、長さ何mm、を選ぶ。図で先に見せて「この形にする」で決める。 */
(function(){
  function polyOfSnap(sn){ if (!sn || !sn.edges) return null; var x = sn.po ? +sn.po[0] || 0 : 0, y = sn.po ? +sn.po[1] || 0 : 0, q = [[x, y]]; sn.edges.forEach(function(e){ if (e.d === "R") x += e.v; if (e.d === "L") x -= e.v; if (e.d === "D") y += e.v; if (e.d === "U") y -= e.v; if (e.d === "A"){ x += +e.dx || 0; y += +e.dy || 0; } q.push([x, y]); }); q.pop(); return q; }
  HB.__polySnap477 = polyOfSnap;
  function otherPoly(){ try { if (!Array.isArray(S.fl) || S.fl.length < 2) return null; var k = S.fi === 0 ? 1 : 0; return polyOfSnap(S.fl[k].snap); } catch(e){ return null; } }
  var st = null;
  function rectOf(){
    var b = bbox(), d = +st.d || 0, a0, a1;
    if (st.side === "U" || st.side === "D"){ a0 = b.x0 + (+st.pos || 0); a1 = a0 + (+st.len || 0); }
    else { a0 = b.y0 + (+st.pos || 0); a1 = a0 + (+st.len || 0); }
    var add = st.op === "add";
    if (st.side === "U") return {x0: a0, x1: a1, y0: add ? b.y0 - d : b.y0, y1: add ? b.y0 : b.y0 + d};
    if (st.side === "D") return {x0: a0, x1: a1, y0: add ? b.y1 : b.y1 - d, y1: add ? b.y1 + d : b.y1};
    if (st.side === "L") return {y0: a0, y1: a1, x0: add ? b.x0 - d : b.x0, x1: add ? b.x0 : b.x0 + d};
    return {y0: a0, y1: a1, x0: add ? b.x1 : b.x1 - d, x1: add ? b.x1 + d : b.x1};
  }
  function sideLen(){ var b = bbox(); return (st.side === "U" || st.side === "D") ? b.w : b.h; }
  function preview(){
    var P = pts(), O = otherPoly(), r = rectOf(), all = P.concat(O || []).concat([[r.x0, r.y0], [r.x1, r.y1]]);
    var xs = all.map(function(q){ return q[0]; }), ys = all.map(function(q){ return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var W = 300, H = 200, sc = Math.min((W - 30) / Math.max(1, x1 - x0), (H - 30) / Math.max(1, y1 - y0)), ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc;
    var f = function(q){ return (q[0] * sc + ox).toFixed(1) + "," + (q[1] * sc + oy).toFixed(1); };
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:340px;display:block;margin:6px auto;background:#fff;border:1px solid #DDE3EA;border-radius:8px">';
    h += '<polygon points="' + P.map(f).join(" ") + '" fill="#EAF2FB" stroke="#1E5AA8" stroke-width="2"/>';
    if (O) h += '<polygon points="' + O.map(f).join(" ") + '" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="5 4"/>';
    var add = st.op === "add";
    h += '<rect x="' + (r.x0 * sc + ox).toFixed(1) + '" y="' + (r.y0 * sc + oy).toFixed(1) + '" width="' + ((r.x1 - r.x0) * sc).toFixed(1) + '" height="' + ((r.y1 - r.y0) * sc).toFixed(1) + '" fill="' + (add ? "rgba(22,163,74,.35)" : "rgba(220,38,38,.3)") + '" stroke="' + (add ? "#15803D" : "#B91C1C") + '" stroke-width="1.5"/>';
    h += '</svg><div class="hint" style="text-align:center">青＝今の' + (S.fl && S.fl[S.fi] ? S.fl[S.fi].name : "") + '　' + (add ? "緑＝足す所" : "赤＝引っ込める所") + (O ? "　点線＝" + (S.fi === 0 ? "2階" : "1階") : "") + '</div>';
    return h;
  }
  function seg(key, list){ return '<div class="seg" style="margin-top:6px">' + list.map(function(o){ return '<button type="button" data-k477="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (String(st[key]) === String(o[0])) + '">' + o[1] + '</button>'; }).join("") + '</div>'; }
  function paint(){
    var mb = $("mbox"), nm = S.fl && S.fl[S.fi] ? S.fl[S.fi].name : "この階";
    mb.innerHTML = '<h3 style="margin:0 0 4px">' + nm + 'の外周を変える</h3>' +
      '<div id="oh477pv">' + preview() + '</div>' +
      seg("op", [["add", "外に出す"], ["cut", "引っ込める"]]) +
      seg("side", [["U", "上の辺"], ["R", "右の辺"], ["D", "下の辺"], ["L", "左の辺"]]) +
      '<div class="sub2" style="margin-top:8px">出幅（何mm出す・引っ込めるか）</div>' + seg("d", [[455, "455"], [910, "910"], [1365, "1365"], [1820, "1820"]]) +
      '<div class="sub2" style="margin-top:8px">出た所の持たせ方</div>' + seg("cant", [["post", "柱で受ける"], ["cant", "柱なし（跳ね出し梁・910まで）"]]) +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
      '<label class="hint">' + ((st.side === "U" || st.side === "D") ? "左の端から" : "上の端から") + '（mm）<input id="oh477pos" type="number" inputmode="numeric" step="455" value="' + st.pos + '" style="width:100%;font-size:16px;min-height:40px"></label>' +
      '<label class="hint">長さ（mm）<input id="oh477len" type="number" inputmode="numeric" step="455" value="' + st.len + '" style="width:100%;font-size:16px;min-height:40px"></label></div>' +
      '<p class="hint" style="margin-top:6px">例：玄関ポーチの上に2階がかぶる家 → 1階で「引っ込める」、下の辺、455。2階が外に出る家 → 2階で「外に出す」。見積には、出た所の軒天・水切り・床の断熱と、受ける梁・柱が自動で入ります。</p>' +
      '<div class="row" style="margin-top:8px"><button class="btn sub" id="oh477no" type="button">やめる</button><button class="btn pri" id="oh477ok" type="button">この形にする</button></div>';
    mb.querySelectorAll("[data-k477]").forEach(function(b){ b.onclick = function(){ var k = b.dataset.k477, v = b.dataset.v; st[k] = k === "d" ? +v : v; if (k === "side"){ st.pos = 0; st.len = sideLen(); } if (k === "cant"){ S.ohCant477 = v; save(); try { calc(); } catch(e){} } paint(); }; });
    var ip = $("oh477pos"), il = $("oh477len"), upd = function(){ st.pos = +ip.value || 0; st.len = +il.value || 0; $("oh477pv").innerHTML = preview(); };
    ip.oninput = upd; il.oninput = upd;
    $("oh477no").onclick = function(){ $("modal").hidden = true; };
    $("oh477ok").onclick = function(){
      if (!(st.len > 0) || !(st.d > 0)){ toast("長さと出幅を入れてください"); return; }
      var res = eraseRect(rectOf(), null, st.op);
      if (typeof res === "string"){ toast(res); return; }
      $("modal").hidden = true; try { drawPlan(); } catch(e){} try { calc(); } catch(e){}
      toast((st.op === "add" ? "外に出しました" : "引っ込めました") + (res.dropped ? "（消えた壁の窓・ドア " + res.dropped + "個は外しました）" : ""));
    };
  }
  HB.__oh477ui = function(){
    st = {op: (S.fi || 0) === 0 ? "cut" : "add", side: "D", d: (S.fi || 0) === 0 ? 455 : 910, pos: 0, len: 0, cant: S.ohCant477 === "cant" ? "cant" : "post"};
    st.len = sideLen(); paint(); $("modal").hidden = false;
  };
})();
