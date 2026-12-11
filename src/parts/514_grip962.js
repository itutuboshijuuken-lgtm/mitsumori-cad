
/* ---------- CAD-962（翔伍 12/07「寸法入れるのも面倒くさい。画面触ってスライドしたら変えれる様に」）----------
   四角の範囲を指で直す取っ手（iPhone の写真の切り抜きと同じ動き）。
   ・4隅と4辺の真ん中に丸。引っぱると、その辺（隅は2辺）だけ動く。四角の中を引っぱると四角ごと動く
   ・動かしている間は寸法を大きく出す。壁の面・通り芯・455の倍数（幅）に吸い付く（吸い付いた所に緑の線）
   ・壁の面は越えない（部屋の中で描いた時）。小さくても200mm
   ・下の数字の欄はそのまま。指で動かすと数字も一緒に変わる（細かい所は数字で直す）
   使い方：var g = GRIP962({ el: 四角のrect, rc: {x0,y0,x1,y1}（この物を直接書き換える）, ib: 部屋の内側 or null, min: 200, onMove: fn });
           g.layout()＝数字で直した後に丸を並べ直す／g.detach()＝閉じる時 */
(function(){
  "use strict";
  if (window.GRIP962) return;
  var NS = "http://www.w3.org/2000/svg", GRN = "#1F9D63", MOD = 455;
  var KEYS = [["x0", "y0"], ["x1", "y0"], ["x1", "y1"], ["x0", "y1"], ["x0", null], ["x1", null], [null, "y0"], [null, "y1"]];
  var F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
  var css = document.createElement("style");
  css.textContent = "#grip962Lab{position:fixed;z-index:2147483000;pointer-events:none;padding:6px 12px;border-radius:12px;background:rgba(255,255,255,.96);border:2px solid " + GRN + ";box-shadow:0 4px 14px rgba(0,0,0,.18);color:#18202A;font-weight:800;text-align:center;white-space:nowrap;line-height:1.25}" +
    "#grip962Lab b{display:block;font-size:24px}#grip962Lab small{display:block;font-size:12px;color:#5B6673}";
  document.head.appendChild(css);
  /* 通り芯（縦・横の壁の芯）。部屋の中を通る線に吸い付く */
  function axes(){
    var ax = { x: [], y: [] }, md = null; try { md = MADO.read(); } catch(e){} if (!md) return ax;
    (md.walls || []).forEach(function(w){ if (!w || !w.a) return; var b = w.b || [w.a[0] + (w.ux || 0) * (w.len || 0), w.a[1] + (w.uy || 0) * (w.len || 0)];
      if (Math.abs(w.a[0] - b[0]) < 5) ax.x.push((w.a[0] + b[0]) / 2); else if (Math.abs(w.a[1] - b[1]) < 5) ax.y.push((w.a[1] + b[1]) / 2); });
    var uniq = function(a){ a.sort(function(p, q){ return p - q; }); return a.filter(function(v, i){ return !i || Math.abs(v - a[i - 1]) > 5; }); };
    ax.x = uniq(ax.x); ax.y = uniq(ax.y); return ax;
  }
  window.GRIP962 = function(o){
    var el = o.el, rc = o.rc, ib = o.ib || null, MIN = o.min || 200, host = el && el.parentNode;
    if (!el || !host || !host.getScreenCTM) return null;
    var AX = axes();
    /* 部屋の中で描いた四角だけ、壁の面で止める（はみ出して置いてある物は止めない） */
    var clamp = !!(ib && rc.x0 >= ib.x0 - 5 && rc.x1 <= ib.x1 + 5 && rc.y0 >= ib.y0 - 5 && rc.y1 <= ib.y1 + 5);
    var g = document.createElementNS(NS, "g"); g.setAttribute("class", "grip962");
    var guide = [0, 1].map(function(){ var l = document.createElementNS(NS, "line"); l.setAttribute("stroke", GRN); l.setAttribute("stroke-width", "1.5"); l.setAttribute("stroke-dasharray", "8 5"); l.setAttribute("vector-effect", "non-scaling-stroke"); l.style.display = "none"; g.appendChild(l); return l; });
    var dots = KEYS.map(function(k){ var c = document.createElementNS(NS, "circle"); c.setAttribute("fill", "#fff"); c.setAttribute("stroke", GRN); c.setAttribute("stroke-width", k[0] && k[1] ? "3" : "2.5"); c.setAttribute("vector-effect", "non-scaling-stroke"); g.appendChild(c); return c; });
    host.appendChild(g);
    var drag = null, lab = null, sig = "", dead = false, tm = null, noClick = 0;
    function ctm(){ try { return host.getScreenCTM(); } catch(e){ return null; } }
    function scale(){ var m = ctm(); return m ? Math.hypot(m.a, m.b) || 1 : 1; }
    function toScr(x, y){ var m = ctm(); if (!m) return null; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }
    function toLoc(cx, cy){ var m = ctm(); if (!m) return null; try { var p = (host.ownerSVGElement || host).createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; } catch(e){ return null; } }
    function ptOf(k){ return [k[0] ? rc[k[0]] : (rc.x0 + rc.x1) / 2, k[1] ? rc[k[1]] : (rc.y0 + rc.y1) / 2]; }
    /* 四角が画面で小さい時は辺の真ん中の丸を出さない（隅の丸と重なる） */
    function midOn(k){ var s = scale(); if (k[0] && !k[1]) return (rc.y1 - rc.y0) * s >= 56; if (k[1] && !k[0]) return (rc.x1 - rc.x0) * s >= 56; return true; }
    function layout(){
      if (dead) return;
      if (!el.isConnected){ if (host.isConnected){ host.appendChild(el); } else { detach(); return; } }
      if (g.parentNode !== host || host.lastChild !== g) host.appendChild(g);   /* 四角より上に */
      var s = scale();
      KEYS.forEach(function(k, i){ var p = ptOf(k), c = dots[i]; c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", ((k[0] && k[1] ? 10 : 8.5) / s).toFixed(2)); c.style.display = midOn(k) ? "" : "none"; });
      var m = ctm(); sig = [rc.x0, rc.y0, rc.x1, rc.y1, m ? [m.a, m.b, m.e, m.f].join(",") : ""].join("|");
    }
    function showGuide(i, vert, v){
      var l = guide[i]; if (v == null){ l.style.display = "none"; return; }
      var a0 = vert ? (ib ? ib.y0 : rc.y0 - 900) : (ib ? ib.x0 : rc.x0 - 900), a1 = vert ? (ib ? ib.y1 : rc.y1 + 900) : (ib ? ib.x1 : rc.x1 + 900);
      if (vert){ l.setAttribute("x1", v); l.setAttribute("x2", v); l.setAttribute("y1", a0); l.setAttribute("y2", a1); } else { l.setAttribute("y1", v); l.setAttribute("y2", v); l.setAttribute("x1", a0); l.setAttribute("x2", a1); }
      l.style.display = "";
    }
    /* 吸い付き：壁の面＞通り芯・幅が455の倍数。吸い付かない時は10mm単位 */
    function snapV(v, ax, other){
      var s = scale(), thr = Math.min(10 / s, 150), thrW = Math.min(18 / s, 250), best = null;
      var walls = ib ? (ax === "x" ? [ib.x0, ib.x1] : [ib.y0, ib.y1]) : [];
      walls.forEach(function(w){ var d = Math.abs(v - w); if (d < thrW && (!best || d < best.d)) best = { v: w, d: d }; });
      if (best) return best;
      AX[ax].forEach(function(t){ var d = Math.abs(v - t); if (d < thr && (!best || d < best.d)) best = { v: t, d: d }; });
      if (other != null){ var w = v - other, k = Math.round(Math.abs(w) / MOD); if (k >= 1){ var t = other + (w < 0 ? -1 : 1) * MOD * k, d = Math.abs(v - t); if (d < thr && (!best || d < best.d)) best = { v: t, d: d }; } }
      if (best) return best;
      var ref = other != null ? other : (ib ? (ax === "x" ? ib.x0 : ib.y0) : 0);
      return { v: ref + Math.round((v - ref) / 10) * 10, d: null };
    }
    function resizeAx(ax, key, v){
      var lo = ax + "0", hi = ax + "1", other = key === lo ? rc[hi] : rc[lo], r = snapV(v, ax, other), nv = r.v;
      var w0 = ib ? ib[lo] : -1e9, w1 = ib ? ib[hi] : 1e9;
      if (key === lo){ if (clamp) nv = Math.max(nv, w0); nv = Math.min(nv, rc[hi] - MIN); }
      else { if (clamp) nv = Math.min(nv, w1); nv = Math.max(nv, rc[lo] + MIN); }
      rc[key] = nv; return r.d != null && nv === r.v ? nv : null;
    }
    function moveAx(ax, dv){
      var lo = ax + "0", hi = ax + "1", s0 = drag.rc0[lo] + dv, s1 = drag.rc0[hi] + dv, a = snapV(s0, ax, null), b = snapV(s1, ax, null), sh, line = null;
      if (a.d != null && (b.d == null || a.d <= b.d)){ sh = a.v - s0; line = a.v; } else if (b.d != null){ sh = b.v - s1; line = b.v; } else sh = a.v - s0;
      s0 += sh; s1 += sh;
      if (clamp){ if (s0 < ib[lo]){ s1 += ib[lo] - s0; s0 = ib[lo]; line = s0; } if (s1 > ib[hi] && s1 - s0 <= ib[hi] - ib[lo] + 1){ s0 -= s1 - ib[hi]; s1 = ib[hi]; line = s1; } }
      rc[lo] = s0; rc[hi] = s1; return line;
    }
    function label(cx, cy){
      if (!lab){ lab = document.createElement("div"); lab.id = "grip962Lab"; document.body.appendChild(lab); }
      var w = rc.x1 - rc.x0, d = rc.y1 - rc.y0, k = drag.k, main, sub = "";
      var lx = ib ? "左の壁から " + F(rc.x0 - ib.x0) : "", ty = ib ? "上の壁から " + F(rc.y0 - ib.y0) : "";
      if (!k){ main = ib ? F(rc.x0 - ib.x0) + "・" + F(rc.y0 - ib.y0) : F(w) + " × " + F(d); sub = ib ? "左の壁から・上の壁から" : "幅 × 奥行"; }
      else if (k[0] && k[1]){ main = F(w) + " × " + F(d); sub = "幅 × 奥行"; }
      else if (k[0]){ main = "幅 " + F(w); sub = lx; }
      else { main = "奥行 " + F(d); sub = ty; }
      lab.innerHTML = "<b>" + main + "</b>" + (sub ? "<small>" + sub + "</small>" : "");
      var bw = lab.offsetWidth || 160, bh = lab.offsetHeight || 54, x = cx - bw / 2, y = cy - bh - 70;   /* 指で隠れない上の方 */
      if (y < 8) y = cy + 60;
      x = Math.max(8, Math.min(innerWidth - bw - 8, x));
      lab.style.left = Math.round(x) + "px"; lab.style.top = Math.round(y) + "px";
    }
    function blocked(e){
      var t = e.target; if (!t || !t.closest) return true;
      if (t.closest("button,input,select,textarea,a,#fl888Adj,#fl888Bar,#k3RectBar,#pad,#modal,#mbox,#grip962Lab")) return true;
      var pd = document.getElementById("pad"); if (pd && !pd.hidden) return true;
      var md = document.getElementById("modal"); if (md && !md.hidden) return true;
      var sv = host.ownerSVGElement || host, r = sv.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }
    function down(e){
      if (dead) return;
      if (drag){ if (!e.isPrimary || e.pointerId !== drag.id) end(); return; }   /* 2本目の指＝拡大・移動。指で直すのはやめる */
      if (!e.isPrimary || blocked(e)) return;
      var best = null;
      KEYS.forEach(function(k, i){ if (!midOn(k)) return; var p = ptOf(k), sp = toScr(p[0], p[1]); if (!sp) return; var d = Math.hypot(e.clientX - sp[0], e.clientY - sp[1]); if (d < 26 && (!best || d < best.d)) best = { k: k, d: d }; });
      var q = toLoc(e.clientX, e.clientY); if (!q) return;
      var k = best ? best.k : null;
      if (!best && !(q[0] > rc.x0 && q[0] < rc.x1 && q[1] > rc.y0 && q[1] < rc.y1)) return;   /* 四角の外は今まで通り */
      e.preventDefault(); e.stopImmediatePropagation();
      drag = { id: e.pointerId, k: k, q0: q, rc0: { x0: rc.x0, y0: rc.y0, x1: rc.x1, y1: rc.y1 } };
      label(e.clientX, e.clientY);
    }
    function move(e){
      if (!drag || dead || e.pointerId !== drag.id) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var q = toLoc(e.clientX, e.clientY); if (!q) return;
      var dx = q[0] - drag.q0[0], dy = q[1] - drag.q0[1], k = drag.k, lx = null, ly = null;
      if (!k){ lx = moveAx("x", dx); ly = moveAx("y", dy); }
      else {
        if (k[0]) lx = resizeAx("x", k[0], drag.rc0[k[0]] + dx);
        if (k[1]) ly = resizeAx("y", k[1], drag.rc0[k[1]] + dy);
      }
      showGuide(0, true, lx); showGuide(1, false, ly);
      layout(); label(e.clientX, e.clientY);
      try { if (o.onMove) o.onMove(rc); } catch(er){}
    }
    function end(){
      if (!drag) return; drag = null; noClick = Date.now();
      ["x0", "y0", "x1", "y1"].forEach(function(k){ rc[k] = Math.round(rc[k]); });   /* 記録はmmの整数 */
      showGuide(0, true, null); showGuide(1, false, null);
      if (lab){ try { lab.remove(); } catch(e){} lab = null; }
      layout(); try { if (o.onMove) o.onMove(rc); } catch(er){}
    }
    function up(e){ if (!drag || e.pointerId !== drag.id) return; e.preventDefault(); e.stopImmediatePropagation(); end(); }
    function click(e){ if (Date.now() - noClick < 400 && !blocked(e)){ e.preventDefault(); e.stopImmediatePropagation(); noClick = 0; } }   /* ボタン（OK など）のクリックは止めない */   /* 指を離した後のクリックで、図面の物が選ばれないように */
    function detach(){
      if (dead) return; dead = true; clearInterval(tm);
      window.removeEventListener("pointerdown", down, true); window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true); window.removeEventListener("click", click, true);
      try { g.remove(); } catch(e){} if (lab){ try { lab.remove(); } catch(e){} lab = null; }
    }
    window.addEventListener("pointerdown", down, true); window.addEventListener("pointermove", move, { capture: true, passive: false });
    window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true); window.addEventListener("click", click, true);
    /* 2本指で拡大・移動した時も、丸の大きさ・場所を合わせる */
    tm = setInterval(function(){ if (dead) return; if (!host.isConnected){ detach(); return; } var m = ctm(), s2 = [rc.x0, rc.y0, rc.x1, rc.y1, m ? [m.a, m.b, m.e, m.f].join(",") : ""].join("|"); if (s2 !== sig || !el.isConnected) layout(); }, 150);
    layout();
    return { layout: layout, detach: detach, dragging: function(){ return !!drag; } };
  };
})();
