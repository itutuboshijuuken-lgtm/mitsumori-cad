
/* ---------- CAD-788：図面の iPhone の操作（2026-11-29 Claude）----------
   翔伍「基本iPhoneの操作に似せれるところは似せる」。採用：①ダブルタップで拡大・全体に戻す ②下から出る画面を下にスワイプで閉じる
   ④長押しでメニュー（詳しく・同じ物を置く・消す） ⑦消した後に「〜を消しました［元に戻す］」。③3本指の戻すは翔伍・Claude とも要らない。
   ・新しい画面（WALK2 が入）の時だけ。道具（壁を描く・置く・消しゴム）・なぞる・下絵の合わせ中・数字パッドの間は、①④は動かない。
   ・タップの処理は止めない（1回目のタップは今まで通り選ぶ。2回目が早ければ拡大する）。 */
(function(){
  "use strict";
  if (window.IPH788) return;
  function on(){ try { return !!(window.WALK2 && WALK2.isOn()); } catch(e){ return false; } }
  function root(){ return document.getElementById("zumenRoot"); }
  function zsvg(){ var r = root(); return r ? r.querySelector('svg[aria-label="平面図"]') : null; }
  function msg(t){ try { toast(t); } catch(e){} }
  function busy(){
    try { var st = window.KAKU2 && KAKU2.state(); if (st && st.tool) return true; } catch(e){}
    try { if (window.KAKU3 && KAKU3.fin && ((KAKU3.fin.tracing && KAKU3.fin.tracing()) || (KAKU3.fin.armed && KAKU3.fin.armed()))) return true; } catch(e){}   /* CAD-812：床を持っている・なぞっている間は、長押しのメニューを出さない */
    if (document.getElementById("k3RectBar")) return true;
    if (document.getElementById("fl888Adj") || document.getElementById("fl888Bar")) return true;   /* CAD-962：［床］で置いている・範囲を直している間も、長押しのメニューを出さない */
    var l = document.getElementById("kakuLayer"); if (l && l.style.display === "block") return true;
    if (document.getElementById("sh786Cap") || document.getElementById("sh787Ed") || document.getElementById("iph788Menu")) return true;
    var pd = document.getElementById("pad"); if (pd && !pd.hidden) return true;
    var md = document.getElementById("modal"); if (md && !md.hidden) return true;
    return false;
  }
  function onPlan(e){ var sv = zsvg(); return !!(on() && sv && (e.target === sv || sv.contains(e.target))); }
  function toMM(cx, cy){ var sv = zsvg(), m = sv && sv.getScreenCTM(); if (!m) return null; var p = sv.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }

  /* ===== ①ダブルタップ・④長押し：指を見る（図面のほかの処理は止めない） ===== */
  var F = {}, last = null, lpT = 0, lpDone = 0;
  window.addEventListener("pointerdown", function(e){
    if (!onPlan(e)){ return; }
    F[e.pointerId] = { x: e.clientX, y: e.clientY, t: Date.now(), m: 0, multi: false };
    var ids = Object.keys(F);
    if (ids.length > 1){ ids.forEach(function(k){ F[k].multi = true; }); lpCancel(); last = null; return; }
    if (!busy()) lpStart(e.clientX, e.clientY);
  }, true);
  window.addEventListener("pointermove", function(e){ var q = F[e.pointerId]; if (!q) return; var d = Math.hypot(e.clientX - q.x, e.clientY - q.y); if (d > q.m) q.m = d; if (d > 10) lpCancel(); }, true);
  function fup(e){
    var q = F[e.pointerId]; if (!q) return; delete F[e.pointerId]; lpCancel();
    if (lpDone && Date.now() - lpDone < 1500){ lpDone = 0; last = null; return; }
    if (e.type !== "pointerup" || q.multi || q.m > 10 || Date.now() - q.t > 300 || busy()){ last = null; return; }
    var now = Date.now();
    if (last && now - last.t < 340 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 36){ last = null; var x = e.clientX, y = e.clientY; setTimeout(function(){ dbl(x, y); }, 0); return; }
    last = { t: now, x: e.clientX, y: e.clientY };
  }
  window.addEventListener("pointerup", fup, true); window.addEventListener("pointercancel", fup, true);

  /* ①ダブルタップ：拡大している時は全体に戻す。全体に近い時は、押した所を中心に2.5倍（写真アプリと同じ） */
  function dbl(cx, cy){
    var z = window.ZUMEN, sv = zsvg(); if (!z || !z.view || !z.ext || !sv || !z.isOpen()) return;
    var vb = z.view(), ext = z.ext(); if (!vb || !ext) return;
    var r = sv.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return;
    var kNow = Math.max(vb[2] / r.width, vb[3] / r.height), kHome = Math.max((ext[2] - ext[0]) / r.width, (ext[3] - ext[1]) / r.height), to, home = kNow < kHome * .7;
    if (home) to = [ext[0], ext[1], ext[2] - ext[0], ext[3] - ext[1]];
    else { var p = toMM(cx, cy); if (!p) return; var s = Math.min(2.5, vb[2] / 1200); if (s < 1.05) return; to = [p[0] - (p[0] - vb[0]) / s, p[1] - (p[1] - vb[1]) / s, vb[2] / s, vb[3] / s]; }
    var t0 = 0, from = vb.slice();
    (function step(ts){ if (!t0) t0 = ts; var u = Math.min(1, (ts - t0) / 200), e2 = 1 - Math.pow(1 - u, 3), v = from.map(function(a, i){ return a + (to[i] - a) * e2; });
      if (u < 1){ z.view(v, true); requestAnimationFrame(step); } else { if (home) z.home(); else z.view(to); } })(0) ;
  }

  /* ===== ④長押しのメニュー（iPhone の長押しメニューと同じ形：押した物の名前・できること・消すは赤） ===== */
  function lpStart(x, y){ lpCancel(); lpT = setTimeout(function(){ lpT = 0; var ids = Object.keys(F); if (ids.length !== 1 || busy()) return; var q = F[ids[0]]; if (!q || q.m > 10) return; if (menuAt(x, y)) lpDone = Date.now(); }, 550); }
  function lpCancel(){ if (lpT){ clearTimeout(lpT); lpT = 0; } }
  function recOf(pk){ var A = pk.t === "o" ? S.sashes : pk.t === "p" ? S.parts2D : pk.t === "fx" ? S.fx : pk.t === "lt" ? S.lights : pk.t === "k" ? S.tenken : pk.t === "r" ? S.tare : null; return A ? A[pk.i] : null; }
  function putName(put, k){ var nm = ""; try { (KAKU2.puts() || []).forEach(function(g){ g[1].forEach(function(it){ if (it[0] === put && it[1] === k) nm = it[2]; }); }); } catch(e){} return nm; }
  function nameOf(pk, r){
    if (pk.t === "o") return (r.cat || "建具") + (r.name ? "（" + r.name + "）" : "");
    if (pk.t === "p") return "間仕切り";
    if (pk.t === "r") return "垂れ壁";
    return putName(pk.t, r.k) || (pk.t === "lt" ? "照明" : pk.t === "k" ? "設備" : "壁の物");
  }
  function menuAt(cx, cy){
    var p = toMM(cx, cy), K2 = window.KAKU2, K3 = window.KAKU3; if (!p || !K2 || !K2.thingAt) return false;
    var pk = K2.thingAt(p[0], p[1]), items = [], title = "";
    if (pk){
      var r = recOf(pk); if (!r) return false; title = nameOf(pk, r);
      if (K3){
        if (pk.t === "o" && K3.sash) items.push(["詳しく（向き・大きさなど）", function(){ K3.sash(pk.i); }]);
        else if (pk.t === "p" && K3.part) items.push(["詳しく（形・位置・長さ）", function(){ K3.part(pk.i); }]);
        else if ((pk.t === "fx" || pk.t === "lt" || pk.t === "k") && K3.thing) items.push(["詳しく", function(){ K3.thing(pk.t, pk.i); }]);
      }
      if (pk.t === "o" && K2.spec) items.push(["同じ物を置く", function(){ K2.spec({ cat: r.cat, name: r.name, w: r.w, h: r.h, frame: r.frame, label: title }); msg(title + "：付けたい壁をタップしてください（終わる時は［やめる］）"); }]);
      else if ((pk.t === "fx" || pk.t === "lt" || pk.t === "k") && K2.specPut && r.k) items.push(["同じ物を置く", function(){ K2.specPut(pk.t, r.k, title); msg(title + "：置きたい所をタップしてください（終わる時は［やめる］）"); }]);
      if (K2.del) items.push(["消す", function(){ K2.del(pk); }, true]);
    } else if (K3 && K3.edgeAt && K3.open){
      var ei = K3.edgeAt(p[0], p[1]); if (ei < 0) return false;
      title = "外壁"; try { title = wallLabel(ei); } catch(e){}
      items.push(["長さを入れる", function(){ K3.open(ei); }]);
    }
    if (!items.length) return false;
    showMenu(cx, cy, title, items); return true;
  }
  function showMenu(cx, cy, title, items){
    hideMenu();
    var cover = document.createElement("div"); cover.id = "iph788Menu";
    cover.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483200;background:rgba(0,0,0,.08)";
    var box = document.createElement("div");
    box.style.cssText = "position:fixed;min-width:220px;max-width:280px;border-radius:14px;overflow:hidden;background:rgba(250,248,244,.97);box-shadow:0 8px 30px rgba(0,0,0,.28);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-size:16px";
    var h = document.createElement("div"); h.textContent = title; h.style.cssText = "padding:10px 16px 8px;font-size:13px;color:#7A6E5E;font-weight:700;border-bottom:1px solid rgba(0,0,0,.08)"; box.appendChild(h);
    items.forEach(function(it, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = it[0];
      b.style.cssText = "display:block;width:100%;text-align:left;padding:13px 16px;border:0;background:transparent;font:inherit;font-weight:600;color:" + (it[2] ? "#D93025" : "#2B2520") + (i < items.length - 1 ? ";border-bottom:1px solid rgba(0,0,0,.08)" : "");
      b.onclick = function(e){ e.stopPropagation(); hideMenu(); try { it[1](); } catch(x){ try { console.warn("[長押し]", x); } catch(y){} } };
      box.appendChild(b);
    });
    cover.appendChild(box); document.body.appendChild(cover);
    var bw = box.offsetWidth, bh = box.offsetHeight, x = Math.max(8, Math.min(window.innerWidth - bw - 8, cx - bw / 2)), y = cy - bh - 24; if (y < 8) y = Math.min(window.innerHeight - bh - 8, cy + 24);
    box.style.left = x + "px"; box.style.top = y + "px";
    ["pointerdown", "pointerup", "click", "touchstart", "touchend"].forEach(function(t){ cover.addEventListener(t, function(e){ e.stopPropagation(); if (t === "click" && e.target === cover) hideMenu(); }); });
  }
  function hideMenu(){ var m = document.getElementById("iph788Menu"); if (m) m.remove(); }

  /* ===== ②下から出る画面を、下にスワイプで閉じる（上の端の取っ手。中身が一番上までスクロールしている時だけ） ===== */
  (function(){ var c = document.createElement("style"); c.textContent = "body.k2z #mbox::before{content:'';display:block;width:40px;height:5px;border-radius:3px;background:rgba(120,100,70,.35);margin:-6px auto 10px}"; document.head.appendChild(c); })();
  function sheetOf(t){
    if (!on() || !t || !t.closest) return null; var el = t.closest("#mbox, #pad"); if (!el) return null;
    if (el.id === "mbox"){ var md = document.getElementById("modal"); if (!md || md.hidden) return null; } else if (el.hidden) return null;
    return el;
  }
  function closeSheet(el){
    if (el.id === "pad"){ try { closePad(); } catch(e){ el.hidden = true; } return; }
    var bs = Array.prototype.slice.call(el.querySelectorAll("button")).filter(function(b){ return b.offsetParent !== null && /^(閉じる|とじる|×|✕|やめる|キャンセル)$/.test((b.textContent || "").trim()); });
    var pref = bs.filter(function(b){ return /^(閉じる|とじる|×|✕)$/.test(b.textContent.trim()); });
    var b = pref[pref.length - 1] || bs[bs.length - 1];
    eatT = 0;   /* 自分で押す「閉じる」は食べない */
    if (b) b.click(); else { var md = document.getElementById("modal"); if (md) md.hidden = true; }
  }
  var sw = null, eatT = 0;
  document.addEventListener("touchstart", function(e){
    sw = null; if (e.touches.length !== 1) return; var el = sheetOf(e.target); if (!el || el.scrollTop > 0) return;
    if (e.target.closest("input,textarea,select,[contenteditable]")) return;
    var t = e.touches[0]; sw = { el: el, x: t.clientX, y: t.clientY, t: Date.now(), dy: 0, go: false };
  }, { passive: true, capture: true });
  document.addEventListener("touchmove", function(e){
    if (!sw) return; var t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.go){ if (dy > 10 && dy > Math.abs(dx) * 1.3 && sw.el.scrollTop <= 0){ sw.go = true; sw.t = Date.now(); sw.y0 = dy; sw.el.style.transition = "none"; } else if (Math.abs(dx) > 10 || dy < -10){ sw = null; return; } else return; }
    e.preventDefault(); sw.dy = Math.max(0, dy - 10); sw.el.style.transform = "translateY(" + sw.dy + "px)";
  }, { passive: false, capture: true });
  function tend(e){
    if (!sw) return; var s = sw; sw = null; if (!s.go) return;
    eatT = Date.now(); var v = s.dy / Math.max(1, Date.now() - s.t);
    s.el.style.transition = "transform .18s ease-out";
    if (e.type === "touchend" && (s.dy > 90 || v > .5)){ s.el.style.transform = "translateY(110%)"; setTimeout(function(){ s.el.style.transition = ""; s.el.style.transform = ""; closeSheet(s.el); }, 180); }
    else { s.el.style.transform = ""; setTimeout(function(){ s.el.style.transition = ""; }, 200); }
  }
  document.addEventListener("touchend", tend, { capture: true }); document.addEventListener("touchcancel", tend, { capture: true });
  document.addEventListener("click", function(e){ if (eatT && Date.now() - eatT < 400){ eatT = 0; e.preventDefault(); e.stopPropagation(); } }, true);   /* 引っぱった指で、下のボタンが押されないように */

  /* ===== ⑦消した後に「〜を消しました［元に戻す］」（メールアプリと同じ。5秒で消える） ===== */
  var NM = { p: "間仕切り", o: "窓・ドア", fx: "壁の物", lt: "照明", k: "設備", r: "垂れ壁" }, snap = null, undoT = 0, banT = 0;
  window.BAN788_QUIET = function(){ snap = null; };   /* CAD-967：アプリが自分で作り直した時（測って描くなど）は「消しました」を出さない */
  function counts(){
    var c = {}; try { c.p = (S.parts2D || []).length; c.o = (S.sashes || []).filter(function(s){ return s && s.drawn; }).length; c.fx = (S.fx || []).length; c.lt = (S.lights || []).length; c.k = (S.tenken || []).length; c.r = (S.tare || []).length;
      var pj = ""; try { pj = PJ.cur || ""; } catch(x){} c.key = pj + "|" + (S.fi || 0) + "|" + (S.mode || "") + "|" + ((S.edges || []).length ? 1 : 0); } catch(e){ c.key = "x"; }
    return c;
  }
  function check(){
    var c = counts(); if (!snap || snap.key !== c.key || Date.now() - undoT < 900 || !on()){ snap = c; return; }
    var gone = []; Object.keys(NM).forEach(function(k){ var d = (snap[k] || 0) - (c[k] || 0); if (d > 0) gone.push(NM[k] + (d > 1 ? d + "つ" : "")); });
    snap = c; if (gone.length) banner(gone.join("と") + "を消しました");
  }
  var save0 = window.save;
  if (typeof save0 === "function") window.save = function(){ var r = save0.apply(this, arguments); try { check(); } catch(e){} return r; };
  document.addEventListener("click", function(e){ var t = e.target; if (t && t.closest && t.closest("#undoBtn,#redoBtn")) undoT = Date.now(); }, true);
  function banner(text){
    var r = root(); if (!r || r.style.display === "none") return;
    var b = document.getElementById("iph788Undo"); if (b) b.remove(); clearTimeout(banT);
    b = document.createElement("div"); b.id = "iph788Undo";
    var sv = zsvg(), top = sv ? Math.max(8, sv.getBoundingClientRect().top + 8) : 80;
    b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:" + top + "px;z-index:2147483050;display:flex;align-items:center;gap:14px;max-width:calc(100% - 24px);padding:8px 8px 8px 16px;border-radius:12px;background:rgba(32,30,28,.92);color:#fff;font-size:15px;font-weight:600;box-shadow:0 4px 16px rgba(0,0,0,.3)";
    var tx = document.createElement("span"); tx.textContent = text; b.appendChild(tx);
    var u = document.createElement("button"); u.type = "button"; u.textContent = "元に戻す"; u.style.cssText = "flex:0 0 auto;min-height:38px;padding:0 12px;border:0;border-radius:8px;background:rgba(255,255,255,.14);color:#8EC5FF;font:inherit;font-weight:800";
    u.onclick = function(e){ e.stopPropagation(); b.remove(); var ub = document.getElementById("undoBtn"); if (ub) ub.click(); };
    b.appendChild(u); document.body.appendChild(b);
    banT = setTimeout(function(){ if (b.parentNode) b.remove(); }, 5000);
  }
  setInterval(function(){ if (!snap) snap = counts(); }, 1000);

  window.IPH788 = { v: 1, dbl: dbl, menuAt: menuAt, banner: banner, counts: counts };
})();
