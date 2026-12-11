
/* ---------- CAD-663：描く（kaku）1回目 ＝ 新しい図面の上で外形をなぞる（2026-11-26 Claude）----------
   この部品は「Claudeの持ち場」。他のAIは中を直さず、直してほしい所はドライブのメモで送ること。
   ・やること：新しい図面（CAD-662 の画面枠 #zumenRoot）の上で、指で外形をなぞれるようにする。
   ・直線に整える所と記録は、今のアプリの fixInk() をそのまま呼ぶ（なぞった点を strokes に入れてから）。
     写して作り直さない。同じ道を通るので、今の①描くと同じ記録になる。なぞった後に寸法の画面（go(2)）へ進むのも同じ。
   ・指を離した時の決まりも今と同じ：閉じたらすぐ整える。閉じていなければ1.3秒待って整える。「整える」「クリア」も同じ言葉。
   ・点は、今の白い紙（幅360）と同じ物差しに直して渡す。
   ・「戻す」「進める」は、本体のボタン（#undoBtn・#redoBtn）を押す（今の寸法画面と同じやり方）。
   ・外形が無い時は、図面を開いたらすぐ、なぞる状態になる。外形がある時は「描き直す」から。
   ・今回は1階だけ。寸法の数字入れ、描き足す・消す、母屋側、2階の外形は次の回から。
   ・⋯の「新しい歩く画面（試験中）」が「入」の時だけ動く。切なら何も足さない・何も変わらない。保存キーは増やさない。 */
(function(){
  "use strict";
  if (window.KAKU) return;
  var VER = 1, NS = "http://www.w3.org/2000/svg", ACC = "#2563B0";
  var A = null, tracing = false, mine = [], cur = null, curEl = null, pid = null, tmFix = 0, tmMsg = 0, tmRef = 0, pend = false, obsRoot = null, obsBody = null;

  function sw(){ try { return !!(window.WALK2 && window.WALK2.isOn()); } catch(e){ return false; } }
  function mado(){ var m = window.MADO; return (m && typeof m.read === "function") ? m : null; }
  function zumen(){ var z = window.ZUMEN; return (z && typeof z.isOpen === "function") ? z : null; }
  function zopen(){ var z = zumen(); try { return !!(z && z.isOpen()); } catch(e){ return false; } }
  function warn(m, e){ try { console.warn("[KAKU] " + m, e || ""); } catch(x){} }
  function rd(){ try { var m = mado(); return m ? m.read() : null; } catch(e){ return null; } }
  /* アプリ側の部品がそろっているか。チュートリアルの最中は使わない（記録の決まりが違うため） */
  function appOk(){
    try { if (typeof HB !== "undefined" && HB && HB.__nbtut === 1) return false; } catch(e){}
    try { return typeof fixInk === "function" && typeof clearInk === "function" && Array.isArray(strokes); } catch(e){ return false; }
  }
  function stacks(){ var u = 0, r = 0; try { u = undoStack.length; r = redoStack.length; } catch(e){} return [u, r]; }
  function boxKey(){ var r = rd(); return (r && r.ok && !r.empty) ? JSON.stringify([r.box, r.outline ? r.outline.length : 0, r.fi || 0]) : "none"; }
  function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  var BTN = "min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);color:var(--ink,#18202A);font:inherit;font-size:14px;font-weight:700;flex:0 0 auto;white-space:nowrap";
  function btn(id, text, fn, main){ var b = el("button", BTN + (main ? ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : ""), text); b.type = "button"; b.id = id; b.onclick = fn; return b; }

  /* ===== 1. 新しい図面の枠に取り付ける ===== */
  function attach(){
    var root = document.getElementById("zumenRoot"); if (!root || !sw()) return null;
    if (A && A.root === root && root.contains(A.row) && root.contains(A.layer)) return A;
    var svg = root.querySelector("svg"), mid = svg ? svg.parentNode : null, bot = root.lastElementChild, top = root.firstElementChild;
    if (!mid || !bot || bot === mid || mid.parentNode !== root) return null;
    var row = el("div", "display:flex;gap:8px;align-items:center;padding:6px 8px;background:var(--panel,#fff);border-top:1px solid var(--line,#DCE3EB);overflow-x:auto");
    row.id = "kakuRow";
    var layer = el("div", "position:absolute;left:0;top:0;right:0;bottom:0;display:none;touch-action:none;background:rgba(255,255,255,.9);z-index:2");
    layer.id = "kakuLayer";
    var ink = document.createElementNS(NS, "svg"); ink.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none";
    /* CAD-953（翔伍 12/07「表示が多すぎて初めての人は指で描けるとわからない」）：
       なぞる前は「指でなぞって家の形を描く」と、指がなぞって動く見本だけ。ほかの始め方（坪数・写真から作る・下絵）は［ほかの始め方］1つにたたむ */
    try { if (!document.getElementById("k953css")){ var c953 = document.createElement("style"); c953.id = "k953css"; c953.textContent = "body.k953empty #fl888Btn,body.k953empty #obj813Btn{display:none!important}"; document.head.appendChild(c953); } } catch(e){}
    var hint = el("div", "position:absolute;left:12px;right:12px;top:22%;text-align:center;pointer-events:none;color:#5B6673");
    var demo = document.createElement("div"); demo.id = "kakuDemo953";
    demo.innerHTML = '<svg viewBox="0 0 220 150" width="220" height="150" style="display:block;margin:0 auto" aria-hidden="true">'
      + '<path d="M40 30 L182 28 L180 76 L128 77 L130 122 L42 120 Z" fill="none" stroke="#CFD8E3" stroke-width="2" stroke-dasharray="5 5"/>'
      + '<path id="kd953p" d="M40 30 L182 28 L180 76 L128 77 L130 122 L42 120 Z" fill="none" stroke="#2E9E5B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">'
      + '<animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.78;1" dur="3.6s" repeatCount="indefinite"/></path>'
      + '<g><circle r="17" fill="rgba(24,32,42,.16)"/><circle r="9" fill="rgba(24,32,42,.42)" stroke="#fff" stroke-width="2"/>'
      + '<animateMotion dur="3.6s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.78;1" calcMode="linear" path="M40 30 L182 28 L180 76 L128 77 L130 122 L42 120 Z"/></g></svg>';
    hint.appendChild(demo);
    hint.appendChild(el("div", "font-size:21px;font-weight:800;color:#18202A;margin-top:10px", "指でなぞって、家の形を描く"));
    hint.appendChild(el("div", "font-size:13px;margin-top:6px", "だいたいでOK。描きながら、まっすぐに直ります"));
    var BS953 = "pointer-events:auto;display:block;margin:10px auto 0;min-height:44px;padding:0 18px;border-radius:4px;border:1px solid #AB9479;background:#FFFAF0;color:#382E24;font:inherit;font-size:14px;font-weight:700;box-shadow:0 1px 2px rgba(60,40,20,.3)";
    /* CAD-963（翔伍 12/07「距離計ではかっていくだけで図面」）：なぞって描く｜測って描く を並べる（入口に賛成 12/07） */
    var ms963 = el("button", "pointer-events:auto;display:block;margin:14px auto 0;min-height:48px;padding:0 20px;border-radius:10px;border:2px solid #1F9D63;background:#EAF7F0;color:#14532D;font:inherit;font-size:15px;font-weight:800", "📏 距離計で測って描く");
    ms963.type = "button"; ms963.id = "kakuMeas963"; ms963.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true); ms963.onclick = function(e){ e.stopPropagation(); if (window.MEAS963) MEAS963.open(); };
    hint.appendChild(ms963);
    var more = el("div", "display:none;margin-top:8px");
    var tsb = el("button", BS953, "坪数から四角で始める");   /* CAD-800 */
    tsb.type = "button"; tsb.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true); tsb.onclick = function(e){ e.stopPropagation(); if (window.tsuboStart800) tsuboStart800(); }; more.appendChild(tsb);
    /* CAD-819（翔伍 11/30「写真読み込み復活させて」）：古い①描くにあった［図面の写真から作る］（CAD-439：AIに図面の写真を読ませて、答えを貼ると家ができる）を、新しい図面のなぞる画面にも */
    var imb = el("button", BS953, "図面の写真から作る（AIに読ませる）");
    imb.type = "button"; imb.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true); imb.onclick = function(e){ e.stopPropagation(); if (window.IMP439open) IMP439open(); }; more.appendChild(imb);
    var shb = el("button", BS953, "図面の写真を下絵に敷く");   /* CAD-856：［下絵］は上の列から外し、写真から作る所にまとめる */
    shb.type = "button"; shb.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true); shb.onclick = function(e){ e.stopPropagation(); var b = document.getElementById("sh786Btn"); if (b) b.click(); }; more.appendChild(shb);
    var mb953 = el("button", "pointer-events:auto;display:block;margin:22px auto 0;min-height:44px;padding:0 16px;border:none;background:none;color:#5B6673;font:inherit;font-size:14px;font-weight:700", "ほかの始め方（坪数・図面の写真）");
    mb953.type = "button"; mb953.id = "kakuMore953"; mb953.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true);
    mb953.onclick = function(e){ e.stopPropagation(); mb953.style.display = "none"; more.style.display = "block"; demo.style.display = "none"; };
    hint.appendChild(mb953); hint.appendChild(more);
    /* CAD-957：新築の時だけ、なぞる前にモジュールを選べる（小さく。今の選びに色） */
    var md957 = el("div", "display:none;margin-top:14px;font-size:12px;color:#5B6673;pointer-events:auto");
    md957.id = "kakuMod957"; md957.addEventListener("pointerdown", function(e){ e.stopPropagation(); }, true);
    var mpaint957 = function(){ var on = (typeof S !== "undefined" && S && S.modul === "1000") ? "1000" : "910"; [].forEach.call(md957.querySelectorAll("button"), function(b){ var y = b.dataset.m957 === on; b.style.setProperty("background", y ? "#E6F1FB" : "#fff", "important"); b.style.setProperty("border", y ? "1.5px solid #185FA5" : "1px solid #DCE3EB", "important"); b.style.setProperty("color", y ? "#0C447C" : "#5B6673", "important"); }); };
    md957.innerHTML = '<div style="margin-bottom:4px">モジュール</div><div style="display:flex;gap:6px;justify-content:center"><button type="button" data-m957="910" style="min-height:40px;padding:0 12px;border-radius:8px;font:inherit;font-size:13px;font-weight:700">尺（910）</button><button type="button" data-m957="1000" style="min-height:40px;padding:0 12px;border-radius:8px;font:inherit;font-size:13px;font-weight:700">メーター（1000）</button></div>';
    [].forEach.call(md957.querySelectorAll("button"), function(b){ b.onclick = function(e){ e.stopPropagation(); try { S.modul = b.dataset.m957; S.colP = colPEff183(); save(); } catch(x){} mpaint957(); }; });
    hint.appendChild(md957);
    hint.__mod957 = function(){ var zo = (typeof S !== "undefined" && S && S.mode === "zo"); md957.style.display = zo ? "block" : "none"; if (zo) mpaint957(); };
    hint.__reset953 = function(){ mb953.style.display = "block"; more.style.display = "none"; demo.style.display = "block"; };
    layer.appendChild(ink); layer.appendChild(hint);
    var msg = el("div", "position:absolute;left:50%;bottom:10px;transform:translateX(-50%);max-width:88%;padding:8px 14px;border-radius:999px;background:rgba(24,32,42,.88);color:#fff;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;display:none;z-index:3");
    msg.id = "kakuMsg";
    var b = { undo: btn("kakuUndo", "戻す", undo), redo: btn("kakuRedo", "進める", redo), clear: btn("kakuClear", "クリア", clear), fix: btn("kakuFix", "整える", function(){ fix(true); }, 1),
              redraw: btn("kakuRedraw", "描き直す", start, 1), cancel: btn("kakuCancel", "やめる", cancel) };
    [b.undo, b.redo, b.clear, b.fix, el("span", "flex:1"), b.redraw, b.cancel].forEach(function(x){ row.appendChild(x); });
    mid.appendChild(layer); mid.appendChild(msg); root.insertBefore(row, bot);
    A = { root: root, mid: mid, row: row, layer: layer, ink: ink, hint: hint, msg: msg, b: b, top: top, top0: top ? top.textContent : "" };
    if (top) top.textContent = "見積即答CAD（" + ((typeof S !== "undefined" && S && Array.isArray(S.fl) && S.fl[S.fi || 0]) ? S.fl[S.fi || 0].name : "1階") + "）";   /* CAD-709：今の階 */   /* CAD-676：描く・置く・印刷まで入ったので、見出しは短く */
    bind(layer);
    if (obsRoot) obsRoot.disconnect();
    obsRoot = new MutationObserver(function(){ onState(); }); obsRoot.observe(root, { attributes: true, attributeFilter: ["style"] });
    try { var z = zumen(); if (z) z.home(); } catch(e){}   /* 道具の列を足したぶん図面の高さが変わるので、全体を出し直す */
    return A;
  }
  function detach(){
    leave();
    if (obsRoot){ obsRoot.disconnect(); obsRoot = null; }
    if (!A) return;
    try { if (A.top && A.top0) A.top.textContent = A.top0; A.row.remove(); A.layer.remove(); A.msg.remove(); } catch(e){}
    A = null;
  }
  function say(t){ if (!A || !t) return; A.msg.textContent = t; A.msg.style.display = "block"; clearTimeout(tmMsg); tmMsg = setTimeout(function(){ if (A) A.msg.style.display = "none"; }, 1800); }
  function show(e, on){ e.style.display = on ? "" : "none"; }
  function able(e, on){ e.disabled = !on; e.style.opacity = on ? "" : ".4"; }
  var autoT720 = false;
  /* CAD-797（翔伍「坪数・平米数・何畳いるね。小さくていいから上の欄に。押すたびに変わるでもいい」）：
     上の題（見積即答CAD（1階））の横に、今の階の広さを小さく出す。押すたびに 坪 → ㎡ → 畳。基本は坪。選んだ物は覚えておく */
  var AU797 = ["tsubo", "m2", "jo"];
  function area797(){
    if (!A || !A.top) return;
    var el = A.top.querySelector("[data-area797]");
    if (!el){ el = document.createElement("button"); el.type = "button"; el.setAttribute("data-area797", "1");
      el.style.cssText = "margin-left:8px;padding:2px 9px;min-height:26px;border-radius:999px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);color:var(--ink,#18202A);font:inherit;font-size:13px;font-weight:800;vertical-align:middle;white-space:nowrap";
      el.addEventListener("pointerdown", function(e){ e.stopPropagation(); });
      el.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); var m = AU797.indexOf(el._m); try { localStorage.setItem("area797", AU797[(m + 1) % 3]); } catch(_){} el._k = ""; area797(); });
      A.top.appendChild(el); }
    var a = 0, bad = false; try { bad = (typeof unknown === "function" && unknown() > 0); a = (typeof areaMM === "function") ? Math.abs(areaMM()) / 1e6 : 0; } catch(e){ bad = true; }
    var r = rd(); if (!r || !r.ok || r.empty || bad || !(a > 0.5)){ el.style.display = "none"; return; }
    var m = "tsubo"; try { m = localStorage.getItem("area797") || "tsubo"; } catch(_){} if (AU797.indexOf(m) < 0) m = "tsubo"; el._m = m;
    var t = m === "m2" ? a.toFixed(2) + "㎡" : m === "jo" ? jo958(a).toFixed(1) + "畳" : (a * 0.3025).toFixed(1) + "坪";
    if (el._k !== t){ el._k = t; el.textContent = t; el.setAttribute("aria-label", "広さ " + t + "（押すと 坪・㎡・畳 が変わります）"); }
    el.style.display = "";
  }
  setInterval(function(){ try { area797(); } catch(e){} }, 1000);
  function refresh(){
    if (!A) return;
    try { area797(); } catch(e){}
    var r = rd(), good = !!(r && r.ok), empty = good && !!r.empty, f1 = true, ok = appOk(), st = stacks();
    if (empty && ok && !tracing && zopen()){ tracing = true; mine = []; ink(); autoT720 = true; }   /* 外形が無い時は、開いたらすぐなぞる状態 */
    else if (tracing && autoT720 && !empty && !mine.length){ autoT720 = false; leave(); }   /* CAD-720：自動でなぞる状態にした後に家を読み込んだら（保存した家を開いた等）、なぞる状態をやめる */
    if (tracing && (!ok || !f1)) leave();
    show(A.b.undo, !tracing); show(A.b.redo, !tracing); show(A.b.redraw, !tracing && ok && f1);
    show(A.b.clear, tracing && mine.length > 0); show(A.b.fix, tracing && mine.length > 0); show(A.b.cancel, tracing && !empty);   /* CAD-953：クリア・整えるは、なぞり始めてから出す */
    try { document.body.classList.toggle("k953empty", tracing && empty); } catch(e){}   /* CAD-953：まだ家が無い時は、物を隠す・床も出さない（なぞるだけの画面に） */
    able(A.b.undo, st[0] > 0); able(A.b.redo, st[1] > 0); able(A.b.clear, mine.length > 0); able(A.b.fix, mine.length > 0);
    A.layer.style.display = tracing ? "block" : "none";
    A.layer.style.background = empty ? "#fff" : "rgba(255,255,255,.9)";
    var hv953 = tracing && !mine.length; if (!hv953 && A.hint.__reset953) A.hint.__reset953(); show(A.hint, hv953); try { if (hv953 && A.hint.__mod957) A.hint.__mod957(); } catch(e957){}   /* CAD-953：隠れたら［ほかの始め方］をたたみ直す */
  }

  /* ===== 2. なぞる ===== */
  function unit(){ var w = A ? A.layer.offsetWidth : 0; return w > 0 ? 360 / w : 1; }   /* 今の白い紙（幅360）と同じ物差し。CAD-787：拡大していても、拡大前の幅で測る */
  function at(e){ var r = A.layer.getBoundingClientRect(), w = A.layer.offsetWidth, k = (w > 0 && r.width > 0) ? r.width / w : 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }   /* CAD-787：下絵を2本指で拡大している時も、なぞる画面の元の点で記録（線が写真と一緒に動く） */
  /* CAD-794 翔伍「書き終わって一気に直すのではなく、書いていきながら直る方が分かりやすい」「戻ってるなと分かる動きの時は戻る」：
     なぞった線はうすく残し、その上に、今までの所を縦・横・斜めの直線に直した線を重ねて出す（指についてくる）。
     指が今描いた線の上を逆にたどった時は、その分の線を消す（描き戻し）。記録に渡す点は今まで通り元の点 */
  function line(){ var g = document.createElementNS(NS, "g"), mk = function(w, op){ var pl = document.createElementNS(NS, "polyline"); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", ACC); pl.setAttribute("stroke-width", w); pl.setAttribute("stroke-opacity", op); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round"); g.appendChild(pl); return pl; }; g._raw = mk("2", ".28"); g._st = mk("2.8", "1"); A.ink.appendChild(g); return g; }
  function ptsStr(s){ return s.map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  function put(g, s){ if (!g._raw){ g.setAttribute("points", ptsStr(s)); return; } g._raw.setAttribute("points", ptsStr(s)); g._st.setAttribute("points", ptsStr(straight(s))); }
  function straight(s){   /* 描きかけの線を縦・横・斜め（20°・70°で分ける。外形の読み取りと同じ）の直線に。最後の辺は指の所まで */
    if (!s || s.length < 4 || typeof rdp !== "function") return s || [];
    var xs = s.map(function(p){ return p[0]; }), ys = s.map(function(p){ return p[1]; }), diag = Math.hypot(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)); if (diag < 24) return s;
    var P = rdp(s, Math.max(5, diag * .035)), runs = [], i;
    var ORI = function(dx, dy){ var a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI), t = Math.min(a, 180 - a); return t < 32 ? "H" : t > 58 ? "V" : "D";   /* CAD-865（翔伍 12/1「斜め対応で描きにくい」）：縦横に寄せる範囲を広げ、斜めは45°前後をはっきり引いた時だけ */ };
    for (i = 0; i < P.length - 1; i++){ var p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); if (len < 6) continue; var o = ORI(dx, dy), ang = Math.atan2(dy, dx), r = runs[runs.length - 1];
      if (r && r.o === o && (o !== "D" || Math.abs(Math.atan2(Math.sin(ang - r.ang), Math.cos(ang - r.ang))) < Math.PI / 12)){ r.pts.push(q); } else runs.push({ o: o, ang: ang, pts: [p, q] }); }
    if (!runs.length) return s;
    runs.forEach(function(r){ var m = r.pts.length, cx = 0, cy = 0; r.pts.forEach(function(p){ cx += p[0]; cy += p[1]; }); cx /= m; cy /= m; var a = r.pts[0], b = r.pts[m - 1], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      r.P = [cx, cy]; r.u = r.o === "H" ? [1, 0] : r.o === "V" ? [0, 1] : [(b[0] - a[0]) / L2, (b[1] - a[1]) / L2]; });
    var prj = function(r, p){ var t = (p[0] - r.P[0]) * r.u[0] + (p[1] - r.P[1]) * r.u[1]; return [r.P[0] + r.u[0] * t, r.P[1] + r.u[1] * t]; };
    var X = function(a, b){ var den = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(den) < 1e-6) return null; var t = ((b.P[0] - a.P[0]) * b.u[1] - (b.P[1] - a.P[1]) * b.u[0]) / den; return [a.P[0] + a.u[0] * t, a.P[1] + a.u[1] * t]; };
    var out = [prj(runs[0], s[0])];
    for (i = 0; i < runs.length - 1; i++){ var c = X(runs[i], runs[i + 1]); out.push(c || prj(runs[i], runs[i].pts[runs[i].pts.length - 1])); }
    out.push(prj(runs[runs.length - 1], s[s.length - 1]));
    return out;
  }
  /* CAD-796（翔伍「ありえない形になる。戻るの修正の精度高めて。無理な構造はそもそもかけないように」）：
     ① 戻る：指が線から少しずれていても、線をなぞり返していれば、指の所（線の上に落とした点）まで正確に消す。一度戻り始めたら少し広めに追う
     ② 尖った折り返し：直した線で、今の辺が1つ前の辺のほぼ真逆（143°超）なら、それも「戻る」として前の辺を指の所まで消す（尖った形は作らない）
     ③ 交差：直した線が自分の線と交わる点は足さない（線はそこで止まる）。閉じる時（描き始めの近く）だけは交わってよい
     消したり止めたりした時は true（呼ぶ側はその点を足さない） */
  var tipEl796 = null, tipT796 = 0;
  function tip796(t){ var now = Date.now(); if (now - tipT796 < 1500) return; tipT796 = now;
    if (!tipEl796){ tipEl796 = document.createElement("div"); tipEl796.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 96px);transform:translateX(-50%);z-index:2147483500;padding:10px 16px;border-radius:12px;background:rgba(180,35,24,.94);color:#fff;font-size:14px;font-weight:800;pointer-events:none;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.2)"; document.body.appendChild(tipEl796); }
    tipEl796.textContent = t; tipEl796.style.display = ""; clearTimeout(tipEl796._t); tipEl796._t = setTimeout(function(){ tipEl796.style.display = "none"; }, 1400); }
  function cross796(a, b, c, d){ var r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0]; if (Math.abs(den) < 1e-9) return null;
    var t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; }
  function bad796(P){ var m = P.length, n = 0, i, j, sz = 0; if (m < 3) return 0;
    P.forEach(function(v){ sz = Math.max(sz, Math.abs(v[0] - P[0][0]), Math.abs(v[1] - P[0][1])); });
    for (i = 0; i < m - 1; i++) for (j = i + 2; j < m - 1; j++){ var X = cross796(P[i], P[i + 1], P[j], P[j + 1]); if (!X) continue; if (i === 0 && j === m - 2 && Math.hypot(X[0] - P[0][0], X[1] - P[0][1]) < Math.max(24, sz * .12)) continue; n++; }
    for (i = 1; i < m - 1; i++){ var ax = P[i][0] - P[i - 1][0], ay = P[i][1] - P[i - 1][1], bx = P[i + 1][0] - P[i][0], by = P[i + 1][1] - P[i][1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la > 8 && lb > 8 && (ax * bx + ay * by) / (la * lb) < -.8) n++; }
    return n; }
  function backUp(c, p, opt){
    var n = c.length; if (n < 3) return false;
    var fp = c._fp || c[n - 1], mx = p[0] - fp[0], my = p[1] - fp[1], ml = Math.hypot(mx, my);
    if (ml < 1.2) return !!c._bk; c._fp = p;
    /* ① 線の上のいちばん近い所（終わりから探す） */
    var best = null, bd = 1e9, acc = 0, k;
    for (k = n - 1; k > 0; k--){ var a = c[k - 1], b = c[k], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-6) continue;
      var t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (L * L))), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < bd){ bd = d; best = { k: k, q: q, u: [dx / L, dy / L], behind: acc + L * (1 - t) }; }
      acc += L; if (acc > 300 && d > bd + 60) break; }
    var TOL = c._bk ? 22 : 15;
    if (best && bd <= TOL && best.behind >= 3 && (mx * best.u[0] + my * best.u[1]) / ml < (c._bk ? -.2 : -.5)){ c.length = best.k; c.push(best.q); c._bk = true; return true; }
    c._bk = false;
    var P = straight(c.concat([p])), m = P.length;
    /* ② 尖った折り返し */
    if (m >= 3){ var A0 = P[m - 2], A1 = P[m - 1], B0 = P[m - 3], ax = A1[0] - A0[0], ay = A1[1] - A0[1], bx = A0[0] - B0[0], by = A0[1] - B0[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la >= 6 && lb >= 6 && (ax * bx + ay * by) / (la * lb) < -.8){
        var tt = Math.max(0, Math.min(1, ((A1[0] - B0[0]) * bx + (A1[1] - B0[1]) * by) / (lb * lb))), q2 = [B0[0] + bx * tt, B0[1] + by * tt];
        var turn = n - 1, td = 1e9; for (k = n - 1; k >= 0; k--){ var dd = Math.hypot(c[k][0] - A0[0], c[k][1] - A0[1]); if (dd < td){ td = dd; turn = k; } else if (dd > td + 60) break; }
        var cut = turn, cd = 1e9; for (k = turn; k >= 0; k--){ var d2 = Math.hypot(c[k][0] - q2[0], c[k][1] - q2[1]); if (d2 < cd){ cd = d2; cut = k; } else if (d2 > cd + 60) break; }
        if (cut >= 1){ c.length = cut + 1; c.push(q2); c._bk = true; return true; } } }
    /* ③ 交差・尖り：点を足すと、直した線の交差か尖った折り返しが増える時は足さない（線はそこで止まる）。閉じる所（描き始めの近く）の交差は数えない */
    if (opt && opt.noCross){ c._blk = false; return false; }   /* CAD-813：床の一部分は交差で止めない（小さい所を描くと指のぶれで止まっていた）。形は離した時に四角に読む */
    var nb = bad796(P), ob = nb ? bad796(straight(c)) : 0;
    if (nb > ob){ c._blk = true; tip796("線を交差させては描けません（戻ってください）"); return true; }
    c._blk = false;
    return false;
  }

  function ink(){ if (!A) return; while (A.ink.firstChild) A.ink.removeChild(A.ink.firstChild); mine.forEach(function(s){ put(line(), s); }); if (aimO) { aimO.mk = null; aimMarkO(); } }
  /* ---------- CAD-818：外形をなぞる時の起点（長押し→ずらす→離す）。虫めがねに金の点 ---------- */
  var aimO = null, aimTmO = 0;
  function aimMarkO(){ if (!A || !aimO || !aimO.q) return; if (!aimO.mk || !aimO.mk.parentNode){ var g = document.createElementNS(NS, "g"); g.style.pointerEvents = "none"; ["ring", "dot"].forEach(function(n2){ var c = document.createElementNS(NS, "circle"); c.setAttribute("fill", n2 === "dot" ? "#B8923F" : "none"); c.setAttribute("stroke", n2 === "dot" ? "#fff" : "#B8923F"); c.setAttribute("stroke-width", n2 === "dot" ? 2 : 1.5); c.setAttribute("r", n2 === "dot" ? 6 : 12); g.appendChild(c); }); A.ink.appendChild(g); aimO.mk = g; }
    [].forEach.call(aimO.mk.childNodes, function(c){ c.setAttribute("cx", aimO.q[0]); c.setAttribute("cy", aimO.q[1]); }); }
  window.__aimingO818 = function(){ return !!(aimO && !aimO.set); };
  function aimEndO(){ if (aimO && aimO.mk) try { aimO.mk.remove(); } catch(x){} aimO = null; }
  window.__aimPtO818 = function(){ if (!A || !aimO || !aimO.q || !tracing) return null; var r = A.layer.getBoundingClientRect(), w = A.layer.offsetWidth, k = (w > 0 && r.width > 0) ? r.width / w : 1; return [r.left + aimO.q[0] * k, r.top + aimO.q[1] * k]; };
  function queue(){ if (pend) return; pend = true; requestAnimationFrame(function(){ pend = false; if (cur && curEl) put(curEl, cur); }); }
  function bind(layer){
    layer.addEventListener("pointerdown", function(e){
      if (!tracing) return; e.preventDefault();
      clearTimeout(aimTmO);
      if (aimO && !aimO.set){ aimEndO(); return; }   /* 起点を合わせている時の2本目の指＝やめる */
      if (cur){ var i = mine.indexOf(cur); if (i >= 0) mine.splice(i, 1); if (curEl) curEl.remove(); cur = null; curEl = null; pid = null; refresh(); return; }   /* 2本目の指が来たら、描きかけの線をやめる */
      clearTimeout(tmFix); pid = e.pointerId; try { layer.setPointerCapture(pid); } catch(x){}
      if (aimO && aimO.set){ cur = [aimO.q.slice(), at(e)]; mine.push(cur); curEl = line(); put(curEl, cur); refresh(); return; }   /* CAD-818：起点が決まっている時は、線は起点から */
      cur = [at(e)]; mine.push(cur); curEl = line(); put(curEl, cur); refresh();
      var pidO = pid, d0O = cur[0].slice();
      aimTmO = setTimeout(function(){ if (!cur || pid !== pidO || cur.some(function(q){ return Math.hypot(q[0] - d0O[0], q[1] - d0O[1]) > 8; })) return; var i2 = mine.indexOf(cur); if (i2 >= 0) mine.splice(i2, 1); if (curEl) curEl.remove(); cur = null; curEl = null; aimO = { id: pidO, set: false, q: d0O, mk: null }; aimMarkO(); say("指をずらして起点を合わせ、離すと決まります"); }, 380);   /* CAD-818：動かさずに長押し＝起点を置く */
    });
    layer.addEventListener("pointermove", function(e){
      if (aimO && !aimO.set && e.pointerId === aimO.id){ var q = at(e), k0 = unit(); mine.forEach(function(s2){ [s2[0], s2[s2.length - 1]].forEach(function(v){ if (v && Math.hypot(v[0] - q[0], v[1] - q[1]) < 22) q = v.slice(); }); }); aimO.q = q; aimMarkO(); return; }   /* 描いた線の端に吸い付く */
      if (cur && e.pointerId === pid && cur.length <= 2 && Math.hypot(at(e)[0] - cur[0][0], at(e)[1] - cur[0][1]) > 8) clearTimeout(aimTmO);
      if (!cur || e.pointerId !== pid) return;
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, k = unit(), i, p, l; if (!evs || !evs.length) evs = [e];
      for (i = 0; i < evs.length; i++){ p = at(evs[i]); if (backUp(cur, p)) continue; l = cur[cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * k > 2) cur.push(p); }
      queue();
    });
    var up = function(e){ clearTimeout(aimTmO); if (aimO && !aimO.set && e.pointerId === aimO.id){ aimO.set = true; aimO.id = null; pid = null; aimMarkO(); say("起点が決まりました。どこを触っても、線は起点から始まります"); return; } if (!cur || e.pointerId !== pid) return; if (aimO && aimO.set) aimEndO(); endStroke(); };
    layer.addEventListener("pointerup", up); layer.addEventListener("pointercancel", up);
  }
  function units(){ var k = unit(); return mine.map(function(s){ return s.map(function(p){ return [p[0] * k, p[1] * k]; }); }).filter(function(s){ return s.length > 0; }); }
  /* 指を離した時。今のアプリの endStroke と同じ決まり（数字は幅360の物差しで） */
  function endStroke(){
    if (curEl && cur) put(curEl, cur); cur = null; curEl = null; pid = null;
    var all = []; units().forEach(function(s){ s.forEach(function(p){ all.push(p); }); });
    if (all.length < 8) return;
    var xs = all.map(function(p){ return p[0]; }), ys = all.map(function(p){ return p[1]; });
    var diag = Math.hypot(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)), a = all[0], b = all[all.length - 1];
    clearTimeout(tmFix);
    if (diag > 60 && Math.hypot(a[0] - b[0], a[1] - b[1]) < diag * 0.15) fix(false);
    else if (diag > 90) tmFix = setTimeout(function(){ if (cur || !mine.length || !tracing) return; fix(false); }, 1300);
  }
  /* 整える：なぞった点をアプリに渡して、アプリの fixInk() を呼ぶ */
  function fix(byButton){
    clearTimeout(tmFix);
    if (!A || !tracing) return { ok: false, why: "not-tracing" };
    if (!appOk()) return { ok: false, why: "no-app" };
    var m = mado(), r0 = m ? m.rev() : 0, done = false;
    try { strokes = units(); fixInk(); done = !m || m.rev() !== r0; }
    catch(e){ warn("整える", e); say("直線に整えられませんでした"); }
    if (!done){ try { clearInk(); } catch(x){} refresh(); return { ok: false, why: "small" }; }   /* 読めなかった時：アプリ側の線だけ片付ける。こちらの線は残す */
    mine = []; tracing = false; ink(); refresh();
    try { var z = zumen(); if (z) z.open(); } catch(e2){}
    setTimeout(function(){ try { if (window.SCALE819) SCALE819.made(); } catch(e3){} }, 700);   /* CAD-953（翔伍 12/07「比率で出しますか？は表示せず自動で」）：寸法はなぞった形から自動（長い辺5,460・455にそろう）。聞かずに「形ができました［描き直す］」だけ少し出す */   /* 新しい外形に合わせて、図面を描き直して全体を出す */
    refresh();
    return { ok: true, byButton: !!byButton };
  }
  function start(){ if (!A || !appOk()) return false; var r = rd(); autoT720 = false; tracing = true; mine = []; ink(); refresh(); return true; }   /* CAD-795：最初になぞって家ができた後に［描き直す］を押すと、すぐ閉じていた（自動でなぞる印が残っていた） */
  function leave(){ clearTimeout(tmFix); tracing = false; mine = []; cur = null; curEl = null; pid = null; if (A){ ink(); A.layer.style.display = "none"; } }
  function cancel(){ leave(); refresh(); return true; }
  function clear(){ clearTimeout(tmFix); mine = []; cur = null; curEl = null; pid = null; ink(); refresh(); return true; }

  /* ===== 3. 戻す・進める（本体のボタンを押す） ===== */
  function press(id){
    var b = document.getElementById(id); if (!b) return false;
    try { if (typeof undoUi === "function") undoUi(); } catch(e){}
    if (b.disabled) return false;
    var k0 = boxKey(); b.click(); refresh();
    if (boxKey() !== k0){ try { var z = zumen(); if (z) z.open(); } catch(e2){} refresh(); }   /* 外形が変わったら、全体を出し直す */
    return true;
  }
  function undo(){ return press("undoBtn"); }
  function redo(){ return press("redoBtn"); }

  /* ===== 4. 見張り（図面が開いた・とじた、アプリのお知らせ、切り替え） ===== */
  function onState(){
    if (!sw()){ detach(); return; }
    if (zopen()){ if (attach()) refresh(); }
    else if (A){ leave(); refresh(); }
  }
  function watchOn(){
    if (obsBody || !document.body) return;
    obsBody = new MutationObserver(function(list){
      var i, j, n;
      for (i = 0; i < list.length; i++) for (j = 0; j < list[i].addedNodes.length; j++){
        n = list[i].addedNodes[j]; if (!n || n.nodeType !== 1) continue;
        if (n.id === "zumenRoot") setTimeout(onState, 0);
        else if (A && n.classList && n.classList.contains("toast") && zopen()) say(n.textContent);   /* アプリのお知らせ（同じ言葉）を、この画面にも出す */
      }
    });
    obsBody.observe(document.body, { childList: true });
  }
  function watchOff(){ if (obsBody){ obsBody.disconnect(); obsBody = null; } }
  window.addEventListener("walk2-switch", function(e){ if (e && e.detail && e.detail.on){ watchOn(); setTimeout(onState, 0); } else { watchOff(); detach(); } });
  window.addEventListener("mado-change", function(){ if (!A) return; clearTimeout(tmRef); tmRef = setTimeout(function(){ if (A && zopen()) refresh(); }, 30); });
  if (sw()){ watchOn(); onState(); }

  window.NAZORU794 = { straight: straight, backUp: backUp, v: 796 };   /* CAD-794：なぞりながら直線にする・描き戻しを、床の一部分・土間・立体の囲みでも同じに使うための共通の口 */
  window.KAKU = {
    v: VER, stage: "描く1",
    state: function(){ var r = rd(), st = stacks(), good = !!(r && r.ok); return { attached: !!A, tracing: tracing, strokes: mine.length, points: mine.reduce(function(n, s){ return n + s.length; }, 0), empty: good && !!r.empty, floor: good && !r.empty ? (r.fi || 0) : 0, undo: st[0], redo: st[1], app: appOk() }; },
    start: start, cancel: cancel, clear: clear, fix: function(){ return fix(true); }, undo: undo, redo: redo
  };
})();
