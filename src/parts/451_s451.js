
/* ---------- CAD-665：描く2回目 ＝ 新しい図面の上で「描き足す・消す・消しゴム」（2026-11-27 Claude）----------
   この部品は「Claudeの持ち場」。他のAIは中を直さず、直してほしい所はドライブのメモで送ること。
   ・やること：新しい図面（#zumenRoot）の道具の列（CAD-664 の #kakuRow）に、今の②寸法と同じ名前・同じ働きの
     「描き足す」「消す」「消しゴム」を足す（11/13 の決定：外形の道具は 描き直す・描き足す・消す・消しゴム の4つ）。
   ・計算は今のアプリの部品をそのまま呼ぶ。写して作り直さない（見積・保存データは今の②寸法と同じになる）。
       描き足す … HB.__kt120 の analyze → applyShape → remap97（今の描き足すのOKと同じ手順）
       消す     … S.noWall を切り替える（今の「消す」と同じ。もう一度タップで戻る）
       消しゴム … eraFromStroke → eraseRect（今の消しゴムと同じ）
   ・違うのは場所だけ：別ページを開かず、新しい図面の上で直接なぞる。描き足すは予告（緑＝増える／赤＝切り取る）を見てOK。
   ・道具を持っている間：1本指＝なぞる、2本指＝拡大・移動。なぞっている途中で2本目の指が来たら、描きかけをやめる。
     「消す」は1本指の移動もそのまま使える（タップだけ拾う）。
   ・今回は1階だけ。⋯の「新しい歩く画面（試験中）」が「入」の時だけ動く。切なら何も足さない。保存キーは増やさない。
   CAD-667（2026-11-27 Claude）で足した物：
   ・「間仕切り」：なぞると間仕切りになる。計算は今の②間取りの pdFinish（HB.__pdFinish127）をそのまま呼ぶ
     （曲がり角・交差での分割・外にはみ出た所の切り捨て・壁への吸い付き・新築は新設／リフォームは今ある壁、も今と同じ）。
     続けて何本でも描ける（道具は持ったまま）。
   ・「消す」を1つにまとめた：間仕切り・ドア・窓・点検口・垂れ壁・照明をタップ→その物を消す（今の②間取りの「消す」と同じ消し方）。
     物が無い所で外壁の線をタップ→その辺の壁を開放（もう一度で戻る。今の②寸法の「消す」と同じ）。物が優先。
   ・下の列を「戻す・進める・外形・間仕切り・消す」にした。「外形」を押すと、描き足す・消しゴム・描き直す の段が開く。
   CAD-668（2026-11-27 Claude）で足した物：「ドア窓」
   ・押すと、今のアプリの選び方（pickerHtml／pickerBind：①種類→②形と枠→③大きさ。寸法を入れる も同じ）がそのまま出る。選んだら閉じる。
   ・壁をタップ→そこに置く（続けて何個でも）。記録・位置の吸い付き（HB.__snap207）・重なる時の横ずらし・玄関ドアの外開き・
     窓を置いた後の「新設／既存／インプラス」の確認（sashAskState）は、今の addStdOpening と同じ。
     ただし「指が壁から25px以内か」だけは、新しい図面の大きさで測る（今の関数は古い画面の大きさで測るため、ここだけ同じ考えで書いた）。
   ・置いたドア・窓を指でつかんで動かす→離した所へ（壁をまたいでもよい）。書く窓口 MADO.write の「建具を動かす」を使う（戻す1回で戻る）。
   ・置いたドアをタップ→開く向きが変わる（タップするたびに4通り：今の「反転」「吊元」と同じ flip の切り替え）。
   ・この画面が開いている間は、アプリの選ぶ画面（#modal）と数字パッドを一番手前に出す。
   CAD-670（2026-11-27 Claude）：「ドア窓」を今のアプリの呼び方「置く」にまとめた。
   ・「置く」→ ドア・窓／照明（DL・CL・レール）／電気（コンセント・スイッチ・火災警報器・壁付け照明）／設備（キッチン〜独立柱）の大きいボタン。選んだら閉じる。
   ・置き方：ドア・窓＝上と同じ。照明・電気＝書く窓口 MADO.write の「置く」（記録は平面図・室内図で置いた時と同じ）。
     電気は一番近い壁（25px以内）の、タップした側の面に付く。高さは今の決まり（コンセント300・スイッチ1200・警報器は天井-150・壁付け照明1800）。
     設備＝今の addTenken を、置く場所（HB.__putAt）だけ渡してそのまま呼ぶ（壁にくっつける・外なら寄せる・向きも今と同じ）。
   ・置いた物（ドア・窓・照明・設備・電気）はつかんで動かせる＝MADO.write の「動かす」。消すは「消す」の道具で（電気も消せるようにした＝MADO.write の「消す」）。
   CAD-686（2026-11-27 Claude）：［置く］で、アプリにある壁の物40種すべてと、設備の残り5種（段差解消・エアコン用コンセント・枕棚・中段棚・床下点検口（大））を置けるように。
     分け方：照明／電気／壁の仕上げ／造作／窓まわり／小物／設備。置き方は MADO.write（室内図で置いた時と同じ記録・同じ大きさの決まり）。
     点の物は今の決まりの高さ、線・面の物は今の決まりの長さ（タップした所が真ん中）、アクセントクロスは壁1面。
     置いた壁の物は、点も線も面も、つかんで動かせる（線・面は長さそのまま）・消すで消せる。
   CAD-673（2026-11-27 Claude）：つかみ方を 11/21 の翔伍の決めにそろえた。
   ・置いた直後と、動かして直した直後（最後に触ってから3秒）は、長押しなしですぐつかめる。それより前の物は長押し（0.45秒）でつかむ。
     ちょっと当たって動くのを防ぐため。長押しの前に指が動いたら、図面を動かす方になる。
   ・「間仕切り」の道具で、描いた間仕切りも同じ決まりで動かせる（壁に直角の向きだけ・227.5mmの目に吸い付く）。
     動かし方は今の movePart（L字の凹みの外へは出さない）をそのまま呼ぶ。描き始めが間仕切りの上でも、すぐ指を動かせば新しい間仕切りを描ける。
     動かした間仕切りにT字でつながっている間仕切りは、端を一緒に伸び縮みさせる（すき間を作らない）。その壁に付いたドア・窓は、元の場所に残るよう位置を直す。 */
(function(){
  "use strict";
  if (window.KAKU2) return;
  var VER = 5, NS = "http://www.w3.org/2000/svg", ADD = "29,122,70", CUT = "192,57,43";
  var A = null, tool = "", open3 = false, spec = null, drag = null, tapP = null, hold = null, holdTm = 0, pdrag = null, recent = Object.create(null), ink = null, prev = null, prevRev = -1, downs = Object.create(null), tapK = null, tmMsg = 0, obsVb = null;

  function sw(){ try { return !!(window.WALK2 && window.WALK2.isOn()); } catch(e){ return false; } }
  function zumen(){ var z = window.ZUMEN; return (z && typeof z.isOpen === "function") ? z : null; }
  function zopen(){ var z = zumen(); try { return !!(z && z.isOpen()); } catch(e){ return false; } }
  function mado(){ var m = window.MADO; return (m && typeof m.read === "function") ? m : null; }
  function rd(){ try { var m = mado(); return m ? m.read() : null; } catch(e){ return null; } }
  function rev(){ try { var m = mado(); return m ? m.rev() : 0; } catch(e){ return 0; } }
  (function(){ var c = document.createElement("style"); c.textContent = "body.k2z #modal{z-index:2147483100!important}body.k2z #pad{z-index:2147483150!important}"; document.head.appendChild(c); })();
  function kt(){ try { return HB.__kt120 || null; } catch(e){ return null; } }
  function warn(m, e){ try { console.warn("[KAKU2] " + m, e || ""); } catch(x){} }
  function tracingK(){ try { return !!(window.KAKU && window.KAKU.state().tracing); } catch(e){ return false; } }
  function appOk(){
    try { if (typeof HB !== "undefined" && HB && HB.__nbtut) return false; } catch(e){}
    try { return typeof S !== "undefined" && S && Array.isArray(S.edges) && S.edges.length >= 4 && typeof pushUndo === "function" && typeof eraseRect === "function" && typeof eraFromStroke === "function" && typeof pts === "function" && !!kt(); } catch(e){ return false; }
  }
  function f1(){ var r = rd(); return !!(r && r.ok && !r.empty); }   /* CAD-709：2階でも使える（名前は昔のまま） */
  function usable(){ return sw() && zopen() && appOk() && f1() && !tracingK(); }
  function plan(){ return A ? A.root.querySelector('svg[aria-label="平面図"]') : null; }
  function el(tag, css, text){ var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function fmtN(v){ return (Math.round(v * 10) / 10).toLocaleString("ja-JP", { maximumFractionDigits: 1 }); }   /* 2,047.5 のような尺の半端も、そのまま出す */
  var BTN = "min-height:44px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:var(--panel,#fff);color:var(--ink,#18202A);font:inherit;font-size:14px;font-weight:700;flex:0 0 auto;white-space:nowrap";
  function btn(id, text, fn){ var b = el("button", BTN, text); b.type = "button"; b.id = id; b.onclick = fn; return b; }

  /* ===== 1. 道具の列に取り付ける ===== */
  function attach(){
    var root = document.getElementById("zumenRoot"), row = document.getElementById("kakuRow");
    if (!root || !row || !root.contains(row)) return null;
    if (A && A.root === root && row.contains(A.b.wall) && row.contains(A.b.door) && row.contains(A.b.era) && row.contains(A.b.grab) && root.contains(A.row2) && A.mid.contains(A.ov)) return A;
    detach();
    var svg = root.querySelector('svg[aria-label="平面図"]'), mid = svg ? svg.parentNode : null; if (!mid) return null;
    var b = { wall: btn("k2Wall", "壁", function(){ pick("wall"); }), door: btn("k2Door", "置く", function(){ choosePut(); }), era: btn("k2Era", "消しゴム", function(){ pick("era"); }), grab: btn("k2Grab", "つかむ", function(){ pick("grab"); }),   /* CAD-1048：つかむ（ピンセット） */
              stop: btn("k2Stop", "やめる", function(){ off(); }), ok: btn("k2Ok", "OK", ok) };
    b.ok.style.cssText += ";background:#1d7a46;border-color:#1d7a46;color:#fff;flex:1"; b.stop.style.flex = "1";
    /* CAD-774：［外形］［間仕切り］→［壁を描く］1つ、［消す］［消しゴム］→［消しゴム］1つ（なぞる＝その所だけ・タップ＝丸ごと）。描き直すは道具の列のまま */
    var at = document.getElementById("kakuRedraw"); [b.wall, b.door, b.era, b.grab].forEach(function(x){ row.insertBefore(x, at && at.parentNode === row ? at : null); });
    row.style.gap = "6px"; Array.prototype.forEach.call(row.querySelectorAll("button"), function(x){ x.style.padding = "0 6px"; x.style.fontSize = "13px"; x.style.flex = "1 1 auto"; x.style.minWidth = "0"; });
    var row2 = el("div", "display:none;gap:8px;padding:0 8px 6px;background:var(--panel,#fff)"); row2.id = "k2Row";
    row2.appendChild(b.stop); row2.appendChild(b.ok); row.parentNode.insertBefore(row2, row.nextSibling);
    var ov = document.createElementNS(NS, "svg"); ov.id = "k2Ov"; ov.setAttribute("preserveAspectRatio", "xMidYMid meet");
    ov.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;z-index:1";
    var msg = el("div", "position:absolute;left:10px;right:10px;top:10px;padding:8px 12px;border-radius:12px;background:rgba(24,32,42,.88);color:#fff;font-size:13px;font-weight:700;line-height:1.45;text-align:center;pointer-events:none;display:none;z-index:3");
    msg.id = "k2Msg";
    var gd = document.createElementNS(NS, "svg"); gd.id = "k2Grid"; gd.setAttribute("preserveAspectRatio", "xMidYMid meet");   /* CAD-1056：方眼（455ごと） */
    gd.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none;z-index:1";
    mid.appendChild(gd); mid.appendChild(ov); mid.appendChild(msg);
    A = { root: root, row: row, row2: row2, mid: mid, ov: ov, gd: gd, msg: msg, b: b };
    mid.addEventListener("pointerdown", onDown, true); mid.addEventListener("pointermove", onMove, true);
    mid.addEventListener("pointerup", onUp, true); mid.addEventListener("pointercancel", onUp, true);
    obsVb = new MutationObserver(syncVb); obsVb.observe(svg, { attributes: true, attributeFilter: ["viewBox"] }); syncVb();
    return A;
  }
  function detach(){
    if (!A) return;
    tool = ""; ink = null; prev = null; tapK = null; downs = Object.create(null);
    try { A.mid.removeEventListener("pointerdown", onDown, true); A.mid.removeEventListener("pointermove", onMove, true); A.mid.removeEventListener("pointerup", onUp, true); A.mid.removeEventListener("pointercancel", onUp, true); } catch(e){}
    if (obsVb){ obsVb.disconnect(); obsVb = null; }
    hiOff();
    try { [A.b.wall, A.b.door, A.b.era, A.b.grab, A.row2, A.ov, A.gd, A.msg].forEach(function(x){ if (x) x.remove(); }); } catch(e){}
    document.body.classList.remove("k2z");
    A = null;
  }
  function syncVb(){ var s = plan(); if (A && s){ var v = s.getAttribute("viewBox"); if (v){ A.ov.setAttribute("viewBox", v); if (A.gd) A.gd.setAttribute("viewBox", v); } grid56(); } }
  /* CAD-1056（翔伍 12/09「マス目が455ずつあればもっとわかりやすそう。方眼用紙みたいに」）：道具を持っている間だけ、図面にうっすら方眼。
     455ごとに点線、910ごとに少し濃い線（通り芯と同じ所）。印刷・ふだんの図面には出さない */
  var seen65 = (typeof WeakSet === "function") ? new WeakSet() : null, tm65 = 0;
  function norm65(){   /* 前のデータで、棚・カウンターの幅が壁の面より長い（芯々で入っている）物は、内々に縮める。1つにつき1回だけ見る */
    if (!seen65 || typeof tkSpan830 !== "function") return; var ch = false;
    (S.tenken || []).forEach(function(o){
      if (!o || seen65.has(o)) return; seen65.add(o);
      if (o.k !== "makura" && o.k !== "chudan" && o.k !== "counter") return;
      try { var sp = tkSpan830(o); if (sp && o.w > sp.span + 0.5){ var c = sp.ay ? "y" : "x", h; o.w = Math.floor(sp.span / 5) * 5; h = o.w / 2; if (o[c] - h < sp.lo - .5) o[c] = sp.lo + h; else if (o[c] + h > sp.hi + .5) o[c] = sp.hi - h; ch = true; } } catch(x){}
    });
    if (ch){ clearTimeout(tm65); tm65 = setTimeout(function(){ try { if (typeof save === "function") save(); if (typeof drawPlan === "function") drawPlan(); } catch(x){} }, 0); }
  }
  function grid56(){
    if (!A || !A.gd) return; var on = !!tool; A.gd.style.display = on ? "block" : "none"; if (!on) return;
    var v = (A.gd.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number); if (v.length < 4 || !(v[2] > 0)) return;
    var key = v.join(","); if (A.gd.dataset.k === key) return; A.gd.dataset.k = key;
    while (A.gd.firstChild) A.gd.removeChild(A.gd.firstChild);
    var G = 455, k = pxmm(), x1 = v[0] + v[2], y1 = v[1] + v[3], NSg = "http://www.w3.org/2000/svg", f = document.createDocumentFragment();
    var mk = function(xa, ya, xb, yb, maj){ var l = document.createElementNS(NSg, "line"); l.setAttribute("x1", xa); l.setAttribute("y1", ya); l.setAttribute("x2", xb); l.setAttribute("y2", yb);
      l.setAttribute("stroke", maj ? "rgba(37,99,176,.30)" : "rgba(37,99,176,.22)"); l.setAttribute("stroke-width", ((maj ? 1 : 0.8) * k).toFixed(2)); if (!maj) l.setAttribute("stroke-dasharray", (2 * k).toFixed(1) + " " + (3 * k).toFixed(1)); f.appendChild(l); };
    for (var x = Math.ceil(v[0] / G) * G; x <= x1; x += G) mk(x, v[1], x, y1, Math.round(x / G) % 2 === 0);
    for (var y = Math.ceil(v[1] / G) * G; y <= y1; y += G) mk(v[0], y, x1, y, Math.round(y / G) % 2 === 0);
    A.gd.appendChild(f);
  }
  function say(t, keep){ if (!A) return; clearTimeout(tmMsg); if (t){ var k3 = document.getElementById("k3Msg"); if (k3) k3.style.display = "none"; }   /* CAD-1055：最初の案内の下に隠れないように */ A.msg.textContent = t || ""; A.msg.style.display = t ? "block" : "none"; if (t && !keep) tmMsg = setTimeout(function(){ if (A && !(tool === "wall" && prev)) A.msg.style.display = "none"; }, 2600); }
  function sayLong(t){ say(t, true); tmMsg = setTimeout(function(){ if (A && A.msg.textContent === t && !(tool === "wall" && prev)) A.msg.style.display = "none"; }, 5000); }   /* 道具を選んだ時の一言は、読めるよう少し長く出す */
  function show(e, on){ e.style.display = on ? "" : "none"; }
  function refresh(){
    if (!A) return;
    var ok = usable();
    if (tool && !ok) off(true);
    grid56();   /* CAD-1056：道具を持っている間だけ方眼 */
    norm65();   /* CAD-1065：芯々で入っている棚・カウンターを内々に直す（絵も見積も） */
    [A.b.wall, A.b.door, A.b.era, A.b.grab].forEach(function(x){ show(x, ok); });
    document.body.classList.toggle("k2z", zopen());
    var map = { wall: A.b.wall, era: A.b.era, put: A.b.door, grab: A.b.grab };
    Object.keys(map).forEach(function(k){ var x = map[k], on = tool === k; x.setAttribute("aria-pressed", on ? "true" : "false"); x.style.background = on ? "var(--ai,#2563B0)" : "var(--panel,#fff)"; x.style.borderColor = on ? "var(--ai,#2563B0)" : "var(--line,#DCE3EB)"; x.style.color = on ? "#fff" : "var(--ink,#18202A)"; x.style.boxShadow = on ? "0 0 0 3px rgba(37,99,176,.28)" : "none"; });   /* CAD-774：選んでいる道具は塗りつぶして光らせる（今どれを持っているか一目で分かる） */
    A.row2.style.display = tool ? "flex" : "none";
    try {   /* CAD-1173（翔伍「操作は統一感」）：置く物を持っている間は、立体の帯と同じ「手で持っている絵」を［やめる］の横に */
      var hs73 = A.row2.querySelector(".h1173"), want73 = tool === "put" && spec && window.PEN1048 && PEN1048.holdArt, sig73 = want73 ? (spec.label || "") + "|" + (spec.put || "") + (spec.k || "") + (spec.cat || "") : "";
      if (hs73 && hs73.dataset.sig !== sig73){ hs73.remove(); hs73 = null; }
      if (want73 && !hs73){ hs73 = el("div", "display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0"); hs73.className = "h1173"; hs73.dataset.sig = sig73;
        hs73.appendChild(PEN1048.holdArt(spec.label || "", window.KOHO && KOHO.specIcon ? KOHO.specIcon(spec) : "", window.KOHO && KOHO.specScale ? KOHO.specScale(spec) : 1, window.KOHO && KOHO.heldKey ? KOHO.heldKey(spec) : ""));
        hs73.appendChild(el("div", "flex:1 1 auto;min-width:0;font-size:13px;font-weight:800;line-height:1.35;color:var(--ink,#18202A)", String(spec.label || "").replace(/^同じ物：/, "") + "を持っています（置きたい所をタップ）"));
        A.row2.insertBefore(hs73, A.row2.firstChild); }
      A.b.stop.style.flex = want73 ? "0 0 auto" : "1";
    } catch(e){}
    show(A.b.ok, tool === "wall" && !!prev); A.b.ok.disabled = !prev; A.b.ok.style.opacity = prev ? "" : ".4";
    if (prev && prevRev !== rev()) dropPrev();   /* 外形が変わったら（戻す・進めるなど）、予告は捨てる */
  }

  /* ===== 2. 道具を持つ・置く ===== */
  function pick(k){
    if (!A || !usable()) return false;
    if (tool === k){ off(); return true; }
    off(true); tool = k; refresh();
    /* CAD-777：道具を選んでも拡大はそのまま（全体に戻さない。翔伍の実機指摘）。家の外に描く時は、2本指で縮めて余白を出す */
    if (k === "wall" || k === "era") window.__dot780 = null;   /* CAD-780：描く・消す道具を持ったら、緑の点は忘れる */
    if (k === "put"){ say((spec ? spec.label : "ドア窓") + "：置きたい壁をタップしてください（続けて置けます。置いた物はつかんで動かせる・ドアはタップで向きが変わる）"); return true; }
    setTimeout(dock48, 60);   /* CAD-1053：持った道具の手を、右下の隅に出す */
    if (k === "grab"){ setTimeout(ends55, 30); sayLong("つかむ：動かしたい物（間仕切り・ドア・窓・置いた物）を触って、そのまま指を動かします。間仕切りの端の丸をつかむと伸び縮み"); return true; }   /* CAD-1048：ピンセット */
    sayLong(k === "wall" ? "壁：家の中をなぞる＝間仕切り／外へはみ出して描く＝外形が広がる（OKで決定）" : "消しゴム：なぞる＝その所だけ消える／タップ＝丸ごと消える（外壁の線をタップ＝その辺が開放）");
    return true;
  }
  /* なぞる道具を持ったら、家のまわりに描ける余白を出す（今の描き足すと同じ：家の大きさの3割＋600mm）。今より狭くはしない */
  function roomy(){
    try {
      var z = zumen(), P = pts(), xs = P.map(function(p){ return p[0]; }), ys = P.map(function(p){ return p[1]; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), m = Math.max(x1 - x0, y1 - y0) * 0.3 + 600;
      var cur = z.view(), want = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m];
      if (cur && cur[0] <= want[0] && cur[1] <= want[1] && cur[0] + cur[2] >= want[0] + want[2] && cur[1] + cur[3] >= want[1] + want[3]) return;
      z.view(want);
    } catch(e){ warn("余白", e); }
  }
  function touch(nid){ if (nid) recent[nid] = Date.now(); }   /* 最後に触った時刻（3秒はすぐつかめる） */
  function fresh(nid){ return !!nid && Date.now() - (recent[nid] || 0) < 3000; }
  function off(quiet){ try { aimEnd818(); clearTimeout(aimTm818); penOff48(); } catch(x){} tool = ""; ink = null; tapK = null; pinch = null; drag = null; tapP = null; endHold(); pdrag = null; dropPrev(); if (A){ clearOv(); if (!quiet) say(""); } refresh(); return true; }
  function clearOv(){ placed60 = []; if (A) while (A.ov.firstChild) A.ov.removeChild(A.ov.firstChild); }
  function dropPrev(){ prev = null; prevRev = -1; if (A){ clearOv(); hiEl = null; if (tool === "wall") say(""); A.b.ok.disabled = true; A.b.ok.style.opacity = ".4"; } }
  function S2(tag, at, parent){ var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function(k){ e.setAttribute(k, at[k]); }); (parent || A.ov).appendChild(e); return e; }

  /* ===== 3. 指の扱い（図面の外枠で、図面より先に受ける） ===== */
  function toPlan(e){ var s = plan(), m = s && s.getScreenCTM(); if (!m) return null; var p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; p = p.matrixTransform(m.inverse()); return [p.x, p.y]; }
  function pxmm(){ var s = plan(), m = s && s.getScreenCTM(); return (m && m.a) ? 1 / m.a : 1; }
  function onPlanTarget(t){ var s = plan(); return !!(s && t && (t === s || s.contains(t) || t === A.mid)); }
  function onDown(e){
    var n = Object.keys(downs).length; downs[e.pointerId] = [e.clientX, e.clientY];
    if (!tool || !onPlanTarget(e.target)) return;
    fin60 = [e.clientX, e.clientY]; opOn60(true);   /* CAD-1060 */
    if (tool !== "put") handOut48();   /* CAD-1053：作業を始めたら手は引っ込む（離すと隅に戻る） */
    if (tool === "put"){ putDown(e, n); return; }
    if (n >= 1 && !pdrag){   /* CAD-777：2本目の指＝描きかけをやめて、2本指で拡大・縮小・移動（壁を描く・消しゴムを持ったままでも） */
      cancelInk(); tapK = null; hiOff(); endHold();
      var ks = Object.keys(downs); if (ks.length >= 2){ pinchStart(ks[0], ks[1]); e.preventDefault(); e.stopPropagation(); try { A.mid.setPointerCapture(e.pointerId); } catch(x){} }
      return;
    }
    if (n > 0) return;                         /* もう別の指が図面を動かしている */
    var p = toPlan(e); if (!p) return;
    e.preventDefault(); e.stopPropagation();
    try { A.mid.setPointerCapture(e.pointerId); } catch(x){}
    if (tool === "wall") dropPrev();
    if (tool === "grab"){ grabDown48(e, p); return; }   /* CAD-1048：［つかむ］（ピンセット） */
    if ((tool === "era" || tool === "wall") && aim818 && aim818.set){   /* CAD-818：起点が決まっている時は、線は起点から（消しゴム・壁を描く） */
      var red0 = tool === "era"; if (tool === "wall") dropPrev(); ink = { id: e.pointerId, pts: [aim818.q, p], el: S2("polyline", { fill: red0 ? "rgba(198,40,40,.12)" : "none", stroke: red0 ? "#C62828" : "#1565c0", "stroke-width": red0 ? 10 : 4, "stroke-opacity": red0 ? ".45" : "1", "stroke-linecap": "round", "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }) }; putInk(); say(red0 ? "消したい所までなぞって、指を離します" : "描きたい所までなぞって、指を離します"); return; }
    if (tool === "era" || (tool === "wall" && partNear(p) < 0)){ var pid8 = e.pointerId, cx8 = e.clientX, cy8 = e.clientY; clearTimeout(aimTm818); aimTm818 = setTimeout(function(){ if (!ink || ink.id !== pid8 || ink.pts.some(function(q){ return Math.hypot(q[0] - ink.pts[0][0], q[1] - ink.pts[0][1]) > 8 * pxmm(); })) return; var k8 = Object.keys(downs); if (k8.length !== 1) return; cancelInk(); tapK = null; hiOff(); aimStart818(pid8, cx8, cy8); }, 380); }   /* CAD-818（翔伍「長押ししても起点でない」）：動かさずに長押し＝起点を置く（床と同じ） */
    if (tool === "era"){ tapK = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), sel: selNow() }; era61Down(e, p); }   /* CAD-774：消しゴムはタップでも使う。指を置いた時点で、丸ごと消える物を赤く出す */
    if (tool === "wall"){
      var qi = partNear(p);
      if (qi >= 0 && fresh(S.parts2D[qi].nid)){ startPdrag(qi, p, e.pointerId); return; }   /* 描いた直後・動かした直後の間仕切りは、すぐつかむ */
      if (qi >= 0){ var pid0 = e.pointerId; endHold(); hold = { part: qi, id: pid0, x: e.clientX, y: e.clientY, p: p }; holdTm = setTimeout(function(){ if (!hold || hold.part == null || !ink || ink.id !== pid0) return; var h = hold; hold = null; cancelInk(); startPdrag(h.part, h.p, pid0); try { if (navigator.vibrate) navigator.vibrate(15); } catch(x){} say("つかみました。指を動かすと動きます（壁に直角の向きだけ）"); }, 450); }
    }
    var red = tool === "era";
    ink = { id: e.pointerId, pts: [p], el: S2("polyline", { fill: red ? "rgba(198,40,40,.12)" : "none", stroke: red ? "#C62828" : "#1565c0", "stroke-width": red ? 10 : 4, "stroke-opacity": red ? ".45" : "1", "stroke-linecap": "round", "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }) };
    putInk();
  }
  function onMove(e){
    if (downs[e.pointerId]){ downs[e.pointerId] = [e.clientX, e.clientY]; fin60 = [e.clientX, e.clientY]; }   /* CAD-1060：指の位置 */
    if (pinch && (e.pointerId == pinch.a || e.pointerId == pinch.b)){ e.preventDefault(); e.stopPropagation(); pinchMove(); return; }
    if (pdrag && e.pointerId === pdrag.id){ e.preventDefault(); e.stopPropagation(); movePdrag(e); return; }
    if (ed55 && e.pointerId === ed55.id){ e.preventDefault(); e.stopPropagation(); endMove55(e); return; }   /* CAD-1055：間仕切りの端 */
    if (hold && hold.part != null && e.pointerId === hold.id && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) endHold();   /* すぐ動かした＝新しい間仕切りを描く */
    if (aim818 && !aim818.set && e.pointerId === aim818.id){ e.preventDefault(); e.stopPropagation(); aimMove818(e.clientX, e.clientY); return; }
    if (tapK && e.pointerId === tapK.id && Math.hypot(e.clientX - tapK.x, e.clientY - tapK.y) > 8){ tapK = null; hiOff(); clearTimeout(aimTm818); }
    if (tool === "put" || tool === "grab"){ putMove(e); return; }
    if (!ink || e.pointerId !== ink.id) return;
    e.preventDefault(); e.stopPropagation();
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, step = 2 * pxmm(), i, p, l; if (!evs || !evs.length) evs = [e];
    for (i = 0; i < evs.length; i++){ p = toPlan(evs[i]); if (!p) continue; l = ink.pts[ink.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > step) ink.pts.push(p); }
    putInk(); if (tool === "wall") live57();   /* CAD-1057：描いている間、227.5 の目に止まった線と長さ・カチッ */
  }
  function onUp(e){
    delete downs[e.pointerId];
    if (!Object.keys(downs).length){ opOn60(false); fin60 = null; }   /* CAD-1060：指を全部離した＝字を戻す */
    if (!Object.keys(downs).length && tool && tool !== "put") setTimeout(dock48, 160);   /* CAD-1053：指を全部離した＝手が隅に戻る */
    if (pinch && (e.pointerId == pinch.a || e.pointerId == pinch.b)){ pinch = null; e.stopPropagation(); return; }
    if (pdrag && e.pointerId === pdrag.id){ e.stopPropagation(); var mvp = Math.abs(pdrag.d || 0) >= 1; endPdrag(e.type === "pointerup"); setTimeout(ends55, 30); if (mvp) last59 = null; else setTimeout(remark59, 40); return; }
    if (ed55 && e.pointerId === ed55.id){ e.stopPropagation(); endUp55(e.type === "pointerup"); return; }
    if (hold && hold.part != null && e.pointerId === hold.id) endHold();
    clearTimeout(aimTm818);
    if (aim818 && !aim818.set && e.pointerId === aim818.id){ e.stopPropagation(); aim818.set = true; aim818.id = null; aimMark818(aim818.q, ""); say("起点が決まりました。どこを触っても、線は起点から始まります。" + (tool === "era" ? "消したい所まで" : "描きたい所まで") + "なぞってください"); return; }
    if (tapK && e.pointerId === tapK.id){ var k = tapK; tapK = null; hiOff(); if (e.type === "pointerup" && Date.now() - k.t < 500){ e.stopPropagation(); cancelInk(); if (k.c61) era61Up(e, k); else tapEdge(e, k.sel); return; } }
    if (tool === "put" || tool === "grab"){ var mv59 = drag && drag.moved; putUp(e); loupe55(e, false); if (tool === "grab"){ var pk03 = pk1103; if (mv59) last59 = null; setTimeout(ends55, 30); if (!mv59) setTimeout(remark59, 40); setTimeout(function(){ band1103(pk03); }, 80); } return; }
    if (!ink || e.pointerId !== ink.id) return;
    e.stopPropagation();
    var P = ink.pts; live57off(); try { ink.el.remove(); } catch(x){} ink = null;
    if (e.type !== "pointerup") return;
    if ((tool === "era" || tool === "wall") && aim818 && aim818.set) aimEnd818();
    if (tool === "wall") finishWall(P); else if (tool === "era") finishEra2(P);
  }
  /* ---------- CAD-818：消しゴムの起点（長押し→ずらす→離す）。壁の芯・壁の端と角に吸い付く。虫めがねに金の点 ---------- */
  var aim818 = null, aimTm818 = 0;
  function snap818(cx, cy){
    var q = toPlan({ clientX: cx, clientY: cy }); if (!q) return null; var k = pxmm(), segs = [], best = null, bd, i;
    try { var O = pts(); for (i = 0; i < O.length; i++) segs.push([O[i], O[(i + 1) % O.length]]); } catch(x){}
    (S.parts2D || []).forEach(function(w){ if (w && isFinite(w.x1)) segs.push([[w.x1, w.y1], [w.x2, w.y2]]); });
    bd = 22 * k; segs.forEach(function(sg){ sg.forEach(function(v){ var d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd){ bd = d; best = v; } }); });
    if (best) return { q: [best[0], best[1]], k: "壁の端・角に吸い付き" };
    bd = 14 * k; segs.forEach(function(sg){ var a = sg[0], b = sg[1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (!L2) return; var t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(x - q[0], y - q[1]); if (d < bd){ bd = d; best = [x, y]; } });
    if (best) return { q: best, k: "壁に吸い付き" };
    return { q: q, k: "" };
  }
  function aimMark818(q, kind){
    if (!A || !q || !aim818) return; var k = pxmm();
    if (!aim818.mk || !aim818.mk.parentNode){ aim818.mk = S2("g", {}); aim818.mk.style.pointerEvents = "none"; S2("circle", { fill: "none", stroke: "#B8923F" }, aim818.mk); S2("circle", { fill: "#B8923F", stroke: "#fff" }, aim818.mk); }
    var r1 = aim818.mk.firstChild, r2 = aim818.mk.lastChild, big = !!kind;
    [r1, r2].forEach(function(c){ c.setAttribute("cx", q[0]); c.setAttribute("cy", q[1]); });
    r2.setAttribute("r", 6 * k); r2.setAttribute("stroke-width", 2 * k); r1.setAttribute("r", (big ? 15 : 11) * k); r1.setAttribute("stroke-width", (big ? 2.5 : 1.5) * k);
  }
  function aimStart818(pid, cx, cy){ aim818 = { id: pid, set: false, q: null, mk: null }; aimMove818(cx, cy); }
  function aimMove818(cx, cy){ if (!aim818) return; var sn = snap818(cx, cy); if (!sn) return; aim818.q = sn.q; aimMark818(sn.q, sn.k); say("指をずらして起点を合わせ、離すと決まります" + (sn.k ? "（" + sn.k + "）" : "")); }
  window.__aiming818 = function(){ return !!(aim818 && !aim818.set); };
  function aimEnd818(){ if (aim818 && aim818.mk) try { aim818.mk.remove(); } catch(x){} aim818 = null; }
  window.__aimPt816 = function(){ if (!aim818 || !aim818.q || (tool !== "era" && tool !== "wall")) return null; var s = plan(), m = s && s.getScreenCTM(); if (!m) return null; var pt = s.createSVGPoint(); pt.x = aim818.q[0]; pt.y = aim818.q[1]; pt = pt.matrixTransform(m); return [pt.x, pt.y]; };
  /* ---------- CAD-1053（翔伍 12/09「描くのもわかりにくい」→ 描くのは指の所＋虫眼鏡に戻す。手は「今持っている道具」の印）----------
     ［壁を描く］［消しゴム］［つかむ］を持つと、その道具を持った手が図面の右下の隅に出る（左利きは左下）。触ったら引っ込み、指を全部離すと戻る。
     ［つかむ］はピンセットの手（じゅうちゃん 12/09）。絵と設定は PEN1048 */
  function dock48(){
    if (!A || !window.PEN1048 || !(tool === "wall" || tool === "era" || tool === "grab")) return;
    if (!PEN1048.on() || Object.keys(downs).length){ return; }
    var o = PEN1048.begin(tool); if (!o){ PEN1048.end(); return; }
    PEN1048.dock(o, A.mid.getBoundingClientRect());
  }
  function handOut48(){ try { if (window.PEN1048) PEN1048.end(); } catch(x){} }
  function penOff48(){ handOut48(); }
  /* ---------- CAD-1057（翔伍 12/09「描く時もカチカチ音みたいなのあるとわかりやすい。起点も227.5ピッチで拾ってくれないと書きたいところに書けない」）----------
     描いている間：線を 227.5 の目（メーターモジュールは 250）に止めた形で見せる（起点・曲がり角・終わり）。長さの寸法、目が1つ進むたびにカチッ。
     端は、直角の壁から 110mm 以内ならその壁に吸い付く（離した時の間仕切りも同じ決まり＝finishPart） */
  var g57 = null;
  function live57off(){ if (g57){ try { g57.remove(); } catch(x){} g57 = null; } }
  function snapE57(v, fixed, horiz){   /* 端：直角の壁から 110mm 以内ならその壁、でなければ目 */
    var best = null; wallsNow().forEach(function(w){ var ax = axW55(w); if (!ax || (horiz ? ax !== "v" : ax !== "h")) return; var c = horiz ? w.a[0] : w.a[1], r0 = horiz ? Math.min(w.a[1], w.b[1]) : Math.min(w.a[0], w.b[0]), r1 = horiz ? Math.max(w.a[1], w.b[1]) : Math.max(w.a[0], w.b[0]);
      if (fixed < r0 - 1 || fixed > r1 + 1) return; var d = Math.abs(v - c); if (d < 110 && (!best || d < best.d)) best = { d: d, c: c }; });
    if (best) return best.c; var b = bbox(); return gSnap(v, horiz ? b.x0 : b.y0);
  }
  function out58(P){ var poly = pts(), tol = Math.max(150, 14 * pxmm()), out = 0; for (var i = 0; i < P.length; i++){ if (!inPoly(P[i], poly) && edgeDist(P[i], poly) > tol) out++; } return out / P.length >= 0.2; }
  function live58(){   /* CAD-1058：外形を広げる（切り取る）形を、描いている間に見せる。離した時と同じ計算 */
    var K = kt(), o = po(), k = pxmm(); if (!K || !K.analyze || !K.applyShape) return false;
    var q = ink.pts.map(function(p){ return [p[0] - o[0], p[1] - o[1]]; }), a = null, r = null;
    try { a = K.analyze(q, 24 * k); } catch(e){} 
    if (!g57 || !g57.parentNode){ g57 = S2("g", {}); g57.style.pointerEvents = "none"; }
    while (g57.firstChild) g57.removeChild(g57.firstChild); placed60 = [];
    if (!a){ return true; }
    if (a.bad){ say("コの字か四角で描いてください"); return true; }
    a.pull = 110;
    try { r = K.applyShape(S.edges.map(function(x){ return Object.assign({}, x); }), a, 28 * k); } catch(e){ r = null; }
    if (!r || !r.ok){ say("⚠ " + ((r && r.msg) || "形をうまく作れません")); return true; }
    var R = r.rect, add = r.mode === "add", col = add ? ADD : CUT;
    S2("rect", { x: R.x0 + o[0], y: R.y0 + o[1], width: R.x1 - R.x0, height: R.y1 - R.y0, fill: "rgba(" + col + ",.30)", stroke: "rgb(" + col + ")", "stroke-width": 2, "vector-effect": "non-scaling-stroke" }, g57);
    dim55([R.x0 + o[0], R.y0 + o[1]], [R.x1 + o[0], R.y0 + o[1]], fmt55(R.x1 - R.x0), -300, g57);
    dim55([R.x0 + o[0], R.y1 + o[1]], [R.x0 + o[0], R.y0 + o[1]], fmt55(R.y1 - R.y0), -300, g57);
    tick55(R.x0 + "," + R.y0 + "," + R.x1 + "," + R.y1);
    say((add ? "増える " : "切り取る ") + fmt55(R.x1 - R.x0) + " × " + fmt55(R.y1 - R.y0) + " mm（離すと形が出ます）");
    return true;
  }
  function live57(){
    if (!ink || !A || ink.pts.length < 2 || typeof gSnap !== "function") return; var k = pxmm(), NZ = window.NAZORU794; if (ink.pts.length <= 3) tk55 = null;
    if (ink.pts.length >= 5 && out58(ink.pts) && live58()) return;   /* CAD-1058：外へはみ出した＝外形を広げる形 */
    var px = ink.pts.map(function(p){ return [p[0] / k, p[1] / k]; }), sv = (NZ && NZ.straight) ? NZ.straight(px) : [px[0], px[px.length - 1]];
    var V = sv.map(function(p){ return [p[0] * k, p[1] * k]; }); if (V.length < 2) return;
    var b = bbox(), segs = [];
    for (var i = 0; i < V.length - 1; i++){ var a = V[i], c = V[i + 1], h = Math.abs(c[0] - a[0]) >= Math.abs(c[1] - a[1]); if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 60) continue; segs.push({ h: h, a: a, c: c, at: gSnap(h ? (a[1] + c[1]) / 2 : (a[0] + c[0]) / 2, h ? b.y0 : b.x0) }); }
    for (var j = segs.length - 1; j > 0; j--) if (segs[j].h === segs[j - 1].h){ segs[j - 1].c = segs[j].c; segs.splice(j, 1); }   /* 同じ向きが続いたら1本 */
    if (!segs.length) return;
    var P = [];   /* 目に止めた点 */
    segs.forEach(function(s, n){
      if (n === 0) P.push(s.h ? [snapE57(s.a[0], s.at, true), s.at] : [s.at, snapE57(s.a[1], s.at, false)]);
      if (n < segs.length - 1){ var t = segs[n + 1]; P.push(s.h ? [t.at, s.at] : [s.at, t.at]); }
      else P.push(s.h ? [snapE57(s.c[0], s.at, true), s.at] : [s.at, snapE57(s.c[1], s.at, false)]);
    });
    if (!g57 || !g57.parentNode){ g57 = S2("g", {}); g57.style.pointerEvents = "none"; }
    while (g57.firstChild) g57.removeChild(g57.firstChild); placed60 = [];
    S2("polyline", { points: P.map(function(q){ return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "), fill: "none", stroke: "#1F9D63", "stroke-width": 5, "stroke-opacity": ".55", "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }, g57);
    col61(P[0][0], P[0][1], "rgba(31,157,99,.35)", "#1F9D63", g57);   /* 起点（CAD-1061：柱のマーク） */
    var msg = [];
    for (var m = 0; m < P.length - 1; m++){ var L = Math.hypot(P[m + 1][0] - P[m][0], P[m + 1][1] - P[m][1]); if (L < 1) continue; dim55(P[m], P[m + 1], fmt55(L), 300, g57); msg.push(fmt55(L)); }
    var e2 = P[P.length - 1]; tick55(Math.round(e2[0]) + "," + Math.round(e2[1]) + "," + P.length);
    if (msg.length) say("長さ " + msg.join(" ＋ ") + " mm（227.5 の目に止まります）");
  }
  /* ---------- CAD-1055（翔伍 12/09「つかむわかりにくい。寸法出して、動かしてる間もどうなるか表示。小さい物は指で隠れるから虫眼鏡と寸法。壁の端をつかんで伸び縮み」）----------
     動かしている間ずっと：どこへ行くかの影と、寸法（間仕切り＝両側の壁までの芯々／ドア・窓・壁の物＝部屋の中の壁の面から／照明・置いた物＝近くの壁の面から）。
     小さい物は虫眼鏡（寸法も映る）。［つかむ］を持つと間仕切りの端に丸が出て、つかむと伸び縮み。値が変わるたびにカチッ。［置く］の中で動かす時も同じ */
  var ed55 = null, tk55 = null;
  function fmt55(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function scr55(q){ var s = plan(), m = s && s.getScreenCTM(); if (!m || !q) return null; var pt = s.createSVGPoint(); pt.x = q[0]; pt.y = q[1]; pt = pt.matrixTransform(m); return [pt.x, pt.y]; }
  function tick55(v){ var k = typeof v === "number" ? String(Math.round(v)) : String(v);   /* CAD-1063：文字の鍵（描く時の端の位置など）でも鳴るように（前は NaN で鳴らなかった） */ if (tk55 !== null && tk55 !== k) try { if (window.SND1047) SND1047.play("tick"); } catch(x){} tk55 = k; }
  function dim55(a, b, lab, off, par){   /* 寸法の線（図面の点 a→b、off＝線の横へのずらし mm）。字は白ふち */
    if (!A || !a || !b) return; var k = pxmm(), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1) return;
    var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, o = off || 0, A1 = [a[0] + nx * o, a[1] + ny * o], B1 = [b[0] + nx * o, b[1] + ny * o], c = "#C2410C";
    var st = { stroke: c, "stroke-width": 1.5, "vector-effect": "non-scaling-stroke" };
    S2("line", Object.assign({ x1: A1[0], y1: A1[1], x2: B1[0], y2: B1[1] }, st), par).setAttribute("class", "d55");
    [A1, B1].forEach(function(P){ S2("line", Object.assign({ x1: P[0] - nx * 5 * k, y1: P[1] - ny * 5 * k, x2: P[0] + nx * 5 * k, y2: P[1] + ny * 5 * k }, st), par).setAttribute("class", "d55"); });
    /* CAD-1060（翔伍 12/09「寸法出るの自分の指に近すぎて指で見えない」）：字は指から離れた所に置く（線の反対側→線の端の方→指の上の順に、指から一番遠い所） */
    var mid = [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2], far = fin60 ? (function(){ var sa = scr55(A1), sb = scr55(B1); return (sa && sb && Math.hypot(sa[0] - fin60[0], sa[1] - fin60[1]) > Math.hypot(sb[0] - fin60[0], sb[1] - fin60[1])) ? A1 : B1; })() : B1;
    var cand = [[mid[0] + nx * 10 * k, mid[1] + ny * 10 * k], [mid[0] - nx * 14 * k, mid[1] - ny * 14 * k], [far[0] + (mid[0] - far[0]) * 0.35 + nx * 10 * k, far[1] + (mid[1] - far[1]) * 0.35 + ny * 10 * k], [far[0] + (mid[0] - far[0]) * 0.35 - nx * 14 * k, far[1] + (mid[1] - far[1]) * 0.35 - ny * 14 * k]], at = cand[0];
    if (fin60){   /* 指・虫眼鏡・ほかの寸法の字に重ならない所。どこにも置けない時は字を出さない（数字は上の帯に出ている） */
      var lpe = document.getElementById("loupe811"), lr = (lpe && lpe.style.display !== "none") ? lpe.getBoundingClientRect() : null, lc = lr ? [lr.left + lr.width / 2, lr.top + lr.height / 2, lr.width / 2 + 22] : null;
      var w60 = String(lab).length * 9 + 10, okAt = null;
      [[-115, 0], [115, 0]].forEach(function(d){ var q = toPlan({ clientX: fin60[0] + d[0], clientY: fin60[1] + d[1] }); if (q) cand.push(q); });
      for (var ci = 0; ci < cand.length && !okAt; ci++){
        var sp = scr55(cand[ci]); if (!sp) continue;
        if (Math.hypot(sp[0] - fin60[0], sp[1] - fin60[1]) < 90) continue;
        if (lc && Math.hypot(sp[0] - lc[0], sp[1] - lc[1]) < lc[2]) continue;
        if (placed60.some(function(b){ return Math.abs(b[0] - sp[0]) < (b[2] + w60) / 2 && Math.abs(b[1] - sp[1]) < 20; })) continue;
        okAt = cand[ci]; placed60.push([sp[0], sp[1], w60]);
      }
      if (!okAt) return;
      at = okAt;
    }
    var t = S2("text", { x: at[0], y: at[1], "font-size": (13 * k).toFixed(1), "font-weight": 800, fill: c, stroke: "#fff", "stroke-width": (4 * k).toFixed(1), "paint-order": "stroke", "text-anchor": "middle", "dominant-baseline": "central" }, par);
    t.textContent = lab; t.style.pointerEvents = "none"; t.setAttribute("class", "d55");
  }
  var fin60 = null, placed60 = [];   /* CAD-1060：今の指の位置（画面の点）と、置いた寸法の字（重ねない） */
  function opOn60(on){ try { document.body.classList.toggle("op1060", !!on); } catch(x){} }   /* CAD-1060：操作している間は、部屋の名前などの字をうすく */
  function axW55(w){ return Math.abs(w.a[1] - w.b[1]) < 1 ? "h" : (Math.abs(w.a[0] - w.b[0]) < 1 ? "v" : ""); }
  /* 平行な壁で、pos（芯の位置）の手前・向こうの一番近い壁。mid＝壁の長さ方向の位置（そこにかかる壁だけ）。skip＝自分 */
  function sides55(ax, pos, mid, skip){
    var lo = null, hi = null; wallsNow().forEach(function(w){
      if (w === skip || axW55(w) !== ax) return; if (skip && skip.t === "p" && w.t === "p" && w.i === skip.i) return;
      var c = ax === "v" ? w.a[0] : w.a[1], r0 = ax === "v" ? Math.min(w.a[1], w.b[1]) : Math.min(w.a[0], w.b[0]), r1 = ax === "v" ? Math.max(w.a[1], w.b[1]) : Math.max(w.a[0], w.b[0]);
      if (mid < r0 - 1 || mid > r1 + 1) return;
      if (c < pos - 1 && (!lo || c > lo.c)) lo = { c: c, th: w.th || 120 }; if (c > pos + 1 && (!hi || c < hi.c)) hi = { c: c, th: w.th || 120 }; });
    return [lo, hi];
  }
  /* 壁 w の上で、u0〜u1（壁の始まりからの長さ）の物の両側：交わる壁の面までのすき間 */
  function faces55(w, u0, u1){
    var ax = axW55(w); if (!ax) return null; var lo = { u: 0, th: 0 }, hi = { u: w.len, th: 0 }, line = ax === "h" ? w.a[1] : w.a[0];
    wallsNow().forEach(function(w2){
      if (w2 === w || !axW55(w2) || axW55(w2) === ax) return;
      var c = ax === "h" ? w2.a[0] : w2.a[1], r0 = ax === "h" ? Math.min(w2.a[1], w2.b[1]) : Math.min(w2.a[0], w2.b[0]), r1 = ax === "h" ? Math.max(w2.a[1], w2.b[1]) : Math.max(w2.a[0], w2.b[0]);
      if (line < r0 - 1 - (w.th || 120) / 2 || line > r1 + 1 + (w.th || 120) / 2) return;
      var u = (ax === "h" ? (c - w.a[0]) * w.ux : (c - w.a[1]) * w.uy); if (u < -1 || u > w.len + 1) return;
      if (u <= u0 + 1 && u >= lo.u) lo = { u: u, th: w2.th || 120 }; if (u >= u1 - 1 && u <= hi.u) hi = { u: u, th: w2.th || 120 };
    });
    return { l: u0 - (lo.u + lo.th / 2), r: (hi.u - hi.th / 2) - u1, lu: lo.u + lo.th / 2, ru: hi.u - hi.th / 2 };
  }
  function onW55(w, u, nOff){ return [w.a[0] + w.ux * u - w.uy * nOff, w.a[1] + w.uy * u + w.ux * nOff]; }
  /* 壁の物の寸法（u0〜u1 の物。side＝出す側 ±1） */
  function wallDims55(w, u0, u1, side, what){
    var f = faces55(w, u0, u1); if (!f) return; var off = side * ((w.th || 120) / 2 + 220);
    if (f.l > 0.5) dim55(onW55(w, f.lu, off), onW55(w, u0, off), fmt55(f.l));
    if (f.r > 0.5) dim55(onW55(w, u1, off), onW55(w, f.ru, off), fmt55(f.r));
    tick55(u0); say((what || "") + "部屋の中の壁の面から  " + fmt55(Math.max(0, f.l)) + " ／ " + fmt55(Math.max(0, f.r)) + " mm");
  }
  /* 自由に置く物（照明・設備）の寸法：近くの壁の面から（x と y）。ex＝物の半分の大きさ */
  function freeDims55(x, y, ex, ey, what){
    var V = sides55("v", x, y, null), H = sides55("h", y, x, null), msg = [];
    if (V[0]){ var a = V[0].c + V[0].th / 2; if (x - ex - a > 0.5){ dim55([a, y], [x - ex, y], fmt55(x - ex - a)); msg.push("左 " + fmt55(x - ex - a)); } }
    if (V[1]){ var b = V[1].c - V[1].th / 2; if (b - x - ex > 0.5){ dim55([x + ex, y], [b, y], fmt55(b - x - ex)); msg.push("右 " + fmt55(b - x - ex)); } }
    if (H[0]){ var c = H[0].c + H[0].th / 2; if (y - ey - c > 0.5){ dim55([x, c], [x, y - ey], fmt55(y - ey - c)); msg.push("上 " + fmt55(y - ey - c)); } }
    if (H[1]){ var d = H[1].c - H[1].th / 2; if (d - y - ey > 0.5){ dim55([x, y + ey], [x, d], fmt55(d - y - ey)); msg.push("下 " + fmt55(d - y - ey)); } }
    tick55(Math.round(x / 5) * 100000 + Math.round(y / 5)); if (msg.length) say((what || "") + "壁の面から  " + msg.join(" ／ ") + " mm");
  }
  function loupe55(e, on){ try { if (!window.LOUPE811 || !LOUPE811.show) return; if (on) LOUPE811.show(e.clientX, e.clientY, A.ov); else LOUPE811.hide(); } catch(x){} }
  /* 間仕切りを動かしている時：影・両側の壁までの芯々・T字でつながった壁の伸び縮み */
  function pdragShow55(){
    var d = pdrag; if (!d || !A) return; var q = d.q, j = (S.parts2D || []).indexOf(q), horiz = d.horiz;
    var c0 = horiz ? q.y1 : q.x1, c = c0 + (d.d || 0), mid = horiz ? (q.x1 + q.x2) / 2 : (q.y1 + q.y2) / 2;
    clearOv();
    var dx = horiz ? 0 : (d.d || 0), dy = horiz ? (d.d || 0) : 0;
    if (Math.abs(d.d || 0) >= 1){
      S2("line", { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, stroke: "#9AA3AE", "stroke-width": 3, "stroke-dasharray": "6 4", "vector-effect": "non-scaling-stroke" });
      var span = [Math.min(horiz ? q.x1 : q.y1, horiz ? q.x2 : q.y2), Math.max(horiz ? q.x1 : q.y1, horiz ? q.x2 : q.y2)];
      (S.parts2D || []).forEach(function(r){ if (r === q) return; var rh = Math.abs(r.y1 - r.y2) < 1; if (rh === horiz) return;
        ["1", "2"].forEach(function(k){ var ex = r["x" + k], ey = r["y" + k], on = horiz ? (Math.abs(ey - c0) < 1 && ex >= span[0] - 1 && ex <= span[1] + 1) : (Math.abs(ex - c0) < 1 && ey >= span[0] - 1 && ey <= span[1] + 1); if (!on) return;
          var o = k === "1" ? "2" : "1"; S2("line", { x1: r["x" + o], y1: r["y" + o], x2: horiz ? r["x" + o] : c, y2: horiz ? c : r["y" + o], stroke: "#2563B0", "stroke-width": 4, "stroke-opacity": ".45", "vector-effect": "non-scaling-stroke" }); }); });   /* 一緒に伸び縮みする壁 */
    }
    S2("line", { x1: q.x1 + dx, y1: q.y1 + dy, x2: q.x2 + dx, y2: q.y2 + dy, stroke: "#2563B0", "stroke-width": 5, "stroke-opacity": ".6", "vector-effect": "non-scaling-stroke" });
    var sd = sides55(horiz ? "h" : "v", c, mid, { t: "p", i: j }), msg = [];
    if (sd[0]){ dim55(horiz ? [mid, sd[0].c] : [sd[0].c, mid], horiz ? [mid, c] : [c, mid], fmt55(c - sd[0].c)); msg.push((horiz ? "上 " : "左 ") + fmt55(c - sd[0].c)); }
    if (sd[1]){ dim55(horiz ? [mid, c] : [c, mid], horiz ? [mid, sd[1].c] : [sd[1].c, mid], fmt55(sd[1].c - c)); msg.push((horiz ? "下 " : "右 ") + fmt55(sd[1].c - c)); }
    tick55(c); say("壁の芯から  " + msg.join(" ／ ") + " mm（離すと決まる）");
  }
  /* ［つかむ］を持っている間：間仕切りの端に丸（つかむと伸び縮み） */
  /* ---------- CAD-1062（翔伍 12/09「突き抜ける前に一旦壁に吸わせてほしい。わざと越えようとしてるなと思ったら超えれる様に。壁についたらピタッみたいな効果音」）----------
     置いた物（棚・家具など）を動かす時：物の端が壁の面に着いたら、そこで止まる（ピタッ）。近くまで来たら面に吸い付く。
     止まってからも指を壁の向こうへ押し続けた（45点より先）＝わざと越える → 越えられる。間仕切りの端を伸ばす時も同じ（直角の壁で一度止まる） */
  var BRK62 = 45;   /* わざとと見なす押し込み（画面の点） */
  function pita62(key){ if (!drag) return; drag.pk62 = drag.pk62 || {}; if (!drag.pk62[key]){ drag.pk62[key] = 1; try { if (window.SND1047) SND1047.play("pita"); } catch(x){} try { if (navigator.vibrate) navigator.vibrate(12); } catch(x){} } }
  function in64(x, y){ try { var P = pts(); return !P || P.length < 3 || inPoly([x, y], P); } catch(e){ return true; } }   /* CAD-1064：家の中か */
  function magnet62(x, y, ex, o){
    var k = pxmm(), pull = Math.max(30, 6 * k), last = drag.last62 || { x: o.x, y: o.y }, brk = drag.brk62 = drag.brk62 || {}, touched = {};
    ["v", "h"].forEach(function(ax){
      var c0 = ax === "v" ? last.x : last.y, c1 = ax === "v" ? x : y, e0 = ax === "v" ? ex[0] : ex[1], lo = ax === "v" ? y - ex[1] : x - ex[0], hi = ax === "v" ? y + ex[1] : x + ex[0], best = null;
      wallsNow().forEach(function(w){
        if (axW55(w) !== ax) return; var pos = ax === "v" ? w.a[0] : w.a[1], r0 = ax === "v" ? Math.min(w.a[1], w.b[1]) : Math.min(w.a[0], w.b[0]), r1 = ax === "v" ? Math.max(w.a[1], w.b[1]) : Math.max(w.a[0], w.b[0]);
        if (hi <= r0 + 1 || lo >= r1 - 1) return;   /* 物の幅の中に壁がかかっていない */
        var h2 = (w.th || 120) / 2, key = ax + Math.round(pos), outer = w.t !== "p";   /* CAD-1064：外壁は越えられない */
        if (c0 < pos){   /* 物が壁の手前（小さい側）にいた（真ん中で見る。壁いっぱいの棚は端が壁の芯まで来ている） */
          var lim = Math.max(pos - h2 - e0, Math.min(c0, pos - 1));   /* 物の端が面に着く所（もう重なっている時は、今の所から先へ行かない） */
          if (c1 > lim - pull && !brk[key]){ var over = (c1 - lim) / k; if (over > BRK62 && !outer){ brk[key] = 1; return; } if (!best || Math.abs(lim - c1) < Math.abs(best.v - c1)) best = { v: lim, key: key }; }
        } else if (c0 > pos){   /* 壁の向こう（大きい側）にいた */
          var lim2 = Math.min(pos + h2 + e0, Math.max(c0, pos + 1));
          if (c1 < lim2 + pull && !brk[key]){ var over2 = (lim2 - c1) / k; if (over2 > BRK62 && !outer){ brk[key] = 1; return; } if (!best || Math.abs(lim2 - c1) < Math.abs(best.v - c1)) best = { v: lim2, key: key }; }
        }
      });
      if (best){ if (ax === "v") x = best.v; else y = best.v; touched[best.key] = 1; pita62(best.key); }
    });
    if (drag.pk62) Object.keys(drag.pk62).forEach(function(kk){ if (!touched[kk]) delete drag.pk62[kk]; });   /* 離れたら、また着いた時に鳴る */
    drag.last62 = { x: x, y: y };
    return [x, y];
  }
  /* CAD-1061（翔伍 12/09「丸が好きじゃない。面とか合わせる物なのに丸じゃわかりにくい。図面の柱のマークみたいにしたら柱動かせるってわかる」）：
     端の印は、図面の柱と同じ「四角に×」。大きさは柱（105角、画面で小さすぎる時は12点） */
  function col61(x, y, fill, stroke, par, cls){
    var k = pxmm(), h = Math.max(105, 12 * k) / 2, g = S2("g", {}, par); if (cls) g.setAttribute("class", cls); g.style.pointerEvents = "none";
    S2("rect", { x: x - h, y: y - h, width: h * 2, height: h * 2, fill: fill, stroke: stroke, "stroke-width": 1.6, "vector-effect": "non-scaling-stroke" }, g);
    S2("line", { x1: x - h, y1: y - h, x2: x + h, y2: y + h, stroke: stroke, "stroke-width": 1.2, "vector-effect": "non-scaling-stroke" }, g);
    S2("line", { x1: x - h, y1: y + h, x2: x + h, y2: y - h, stroke: stroke, "stroke-width": 1.2, "vector-effect": "non-scaling-stroke" }, g);
    return g;
  }
  function ends55(){
    if (!A || tool !== "grab" || pdrag || ed55 || drag) return; var k = pxmm();
    Array.prototype.forEach.call(A.ov.querySelectorAll(".e55"), function(x){ x.remove(); });
    (S.parts2D || []).forEach(function(q){ ["1", "2"].forEach(function(n){ col61(q["x" + n], q["y" + n], "rgba(255,255,255,.9)", "#2563B0", null, "e55"); }); });   /* CAD-1061：柱のマーク */
  }
  function endStart55(cs, e){
    ed55 = { cs: cs, q: null, k: null, id: e.pointerId, x0: e.clientX, y0: e.clientY, c: null }; tk55 = null; try { A.mid.setPointerCapture(e.pointerId); } catch(x){}
    if (cs.length === 1){ ed55.q = S.parts2D[cs[0].i]; ed55.k = cs[0].k; }
    say("端をつまみました。壁の向きに動かすと伸び縮みします");
  }
  function endMove55(e){
    var d = ed55; if (!d) return; var P = toPlan(e); if (!P) return;
    if (!d.q){ var mx = e.clientX - d.x0, my = e.clientY - d.y0; if (Math.hypot(mx, my) < 8) return; var want = Math.abs(mx) > Math.abs(my), pk5 = d.cs[0];
      var best5 = -1; d.cs.forEach(function(c){ var r = S.parts2D[c.i]; if (!r || (Math.abs(r.y1 - r.y2) < 1) !== want) return; var o = c.k === "1" ? "2" : "1", ax = want ? "x" : "y", mv = want ? mx : my, sc = ((r[ax + c.k] - r[ax + o]) * mv > 0) ? 2 : 1; if (sc > best5){ best5 = sc; pk5 = c; } });   /* 同じ向きの壁が2本ある時は、伸びる方 */
      d.q = S.parts2D[pk5.i]; d.k = pk5.k; }
    var q = d.q, h = Math.abs(q.y1 - q.y2) < 1, o = d.k === "1" ? "2" : "1";
    var c = snapEnd(q, d.k, h ? P[0] : P[1]);
    (function(){   /* CAD-1062：直角の壁を越える前に、一度その壁（芯）で止まる。押し込み 45点より先＝わざと越える */
      var c0 = d.c0 != null ? d.c0 : (d.c0 = q[(h ? "x" : "y") + d.k]), fixed = h ? q.y1 : q.x1, kk = pxmm(), raw = h ? P[0] : P[1]; d.brk62 = d.brk62 || {};
      var hit = null; wallsNow().forEach(function(w){ var ax = axW55(w); if (!ax || ax === (h ? "h" : "v")) return; if (w.t === "p" && S.parts2D[w.i] === q) return;
        var pos = h ? w.a[0] : w.a[1], r0 = h ? Math.min(w.a[1], w.b[1]) : Math.min(w.a[0], w.b[0]), r1 = h ? Math.max(w.a[1], w.b[1]) : Math.max(w.a[0], w.b[0]); if (fixed < r0 - 1 || fixed > r1 + 1) return;
        if (Math.abs(pos - c0) < 1) return; var key = Math.round(pos);
        if (((c0 < pos && c > pos) || (c0 > pos && c < pos)) && !d.brk62[key]){ var over = Math.abs(raw - pos) / kk; if (over > BRK62){ d.brk62[key] = 1; return; } if (!hit || Math.abs(pos - c0) < Math.abs(hit.pos - c0)) hit = { pos: pos, key: key }; } });
      if (hit){ c = hit.pos; if (d.pita !== hit.key){ d.pita = hit.key; try { if (window.SND1047) SND1047.play("pita"); } catch(x){} try { if (navigator.vibrate) navigator.vibrate(12); } catch(x){} } } else d.pita = null;
    })();
    d.c = c; clearOv();
    var a = [q["x" + o], q["y" + o]], b = h ? [c, q.y1] : [q.x1, c];
    S2("line", { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, stroke: "#9AA3AE", "stroke-width": 3, "stroke-dasharray": "6 4", "vector-effect": "non-scaling-stroke" });
    S2("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#2563B0", "stroke-width": 5, "stroke-opacity": ".6", "vector-effect": "non-scaling-stroke" });
    col61(b[0], b[1], "rgba(37,99,176,.35)", "#2563B0");   /* CAD-1061：動かしている柱 */
    var len = Math.abs(h ? c - a[0] : c - a[1]); dim55(a, b, fmt55(len), (h ? 1 : -1) * 260);
    var bad = len < 100 ? "100mmより短くはできません" : "";
    if (!bad){ var j5 = (S.parts2D || []).indexOf(q); if (j5 < 0) (S.parts2D || []).forEach(function(r, i){ if (q.nid && r.nid === q.nid) j5 = i; }); var L0 = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1, nq = { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2 }; nq[(h ? "x" : "y") + d.k] = c;
      var L1 = Math.hypot(nq.x2 - nq.x1, nq.y2 - nq.y1) || 1, vx = (nq.x2 - nq.x1) / L1, vy = (nq.y2 - nq.y1) / L1, ux = (q.x2 - q.x1) / L0, uy = (q.y2 - q.y1) / L0;
      if ((S.sashes || []).some(function(sa){ if (!sa.host || sa.host.t !== "p" || sa.host.i !== j5 || typeof sa.pos !== "number") return false; var X = q.x1 + ux * sa.pos, Y = q.y1 + uy * sa.pos, np = (X - nq.x1) * vx + (Y - nq.y1) * vy; return np < -1 || np + (sa.w || 0) > L1 + 1; })) bad = "ドア・窓が付いているので、そこまでは縮められません"; }
    tick55(c);
    say(bad ? "⚠ " + bad : "長さ " + fmt55(len) + " mm（離すと決まる）");
  }
  function endUp55(ok){ var d = ed55; ed55 = null; clearOv(); if (!d) return; if (ok && d.c != null && d.q){ var L5 = S.parts2D || [], q5 = L5.indexOf(d.q) >= 0 ? d.q : L5.filter(function(r){ return d.q.nid && r.nid === d.q.nid; })[0]; var r = q5 ? setPartEnd(q5, d.k, d.c) : null;   /* 2階建ての読み直しで物が入れ替わっていても、nid で探し直す */ if (r && r.ok) say("長さを変えました（戻すで戻せます）"); } setTimeout(ends55, 30); }
  /* ---------- CAD-1059（翔伍 12/09「なにつかんでるかわからないし、壁動かしたいのに棚ばっかりすわれる」）----------
     触った瞬間に、つまんだ物を緑で光らせて名前を出す（違う時の次の候補の名前も）。
     指が壁（間仕切り）の線の上なら、棚・家具より壁を先につまむ。同じ所をもう一度触ると次の候補に切り替わる。
     ［物を隠す］の間は、壁だけつまめる */
  var last59 = null;
  function key59(c){ return c ? c.t + ":" + c.i : ""; }
  function putName59(t, k){ var r = ""; try { PUTS.forEach(function(g){ (g[1] || []).forEach(function(it){ if (!r && it[0] === t && it[1] === k) r = String(it[2]).replace(/（.*?）/g, ""); }); }); } catch(x){} return r; }
  function name59(c){
    if (!c) return ""; try {
      if (c.t === "p") return "間仕切り"; if (c.t === "r") return "垂れ壁";
      if (c.t === "o"){ var sa = S.sashes[c.i]; return (sa && typeof typeOf === "function" && typeOf(sa) === "door") ? "ドア" : "窓"; }
      if (c.t === "k"){ var o = S.tenken[c.i]; return (o && (putName59("tk", o.k) || o.name)) || "置いた物"; }
      if (c.t === "lt"){ var l = S.lights[c.i]; return (l && putName59("lt", l.k)) || "照明"; }
      if (c.t === "fx"){ var f = (S.fx || [])[c.i]; return (f && putName59("fx", f.kind || f.k)) || "電気の物"; }
      if (c.t === "fp"){ var t = (S.tatami || [])[c.i], P0 = window.FLPAT789, k0 = t ? String(t.fk || "") : ""; return t && t.fk === "flDoma" ? "土間" : ((P0 && P0.names && P0.names[k0.indexOf("tatami") >= 0 ? "tatami" : k0]) || "床") + "（床の一部分）"; }
      if (c.t === "rm"){ var r = (S.rm1039 || [])[c.i]; return "撤去" + (r && r.o && typeof typeOf === "function" && typeOf(r.o) === "door" ? "（ドア）" : "（窓）"); }
    } catch(x){} return "物";
  }
  function cands59(p){
    var cl = []; try { cl = thingAt(p, null, true) || []; } catch(x){}
    if (window.__hide369) cl = cl.filter(function(c){ return c.t === "p"; });   /* 物を隠している間は壁だけ */
    var onWall = Math.max(70, 9 * pxmm());   /* 指が壁の線の上（壁の厚みの半分＋指先の少し）なら、壁を先に */
    var w = cl.filter(function(c){ return c.t === "p" && c.d <= onWall; }).sort(function(a, b){ return a.d - b.d; });
    if (w.length){ cl = w.concat(cl.filter(function(c){ return w.indexOf(c) < 0; })); }
    if (tool === "era" && !window.__hide369){ var mo = eraMore1092(p); cl = mo.filter(function(c){ return c.t === "rm"; }).concat(cl, mo.filter(function(c){ return c.t !== "rm"; })); }   /* CAD-1092：消しゴムは何でも消せる。撤去の赤い点線は壁より先（壁の上に描いてある印なので）、床の一部分・土間は最後 */
    return cl;
  }
  /* CAD-1092（翔伍 12/14「消しゴムは何でも消せる事」）：今まで消しゴムで消せなかった物
     ・床の一部分／土間（S.tatami の part・flDoma）：中を触ると候補の最後に入る（同じ所をもう一度触ると次の候補）
     ・窓・ドアの撤去（S.rm1039 の赤い点線）：消すと、その窓・ドアは無かった事になる（撤去の見積も消える） */
  function eraMore1092(p){
    var c = [];
    try {
      (S.rm1039 || []).forEach(function(r, k){ if (!r || !r.A || !r.B) return; var d = segDist2(p, r.A, r.B); if (d < 26 * pxmm()) c.push({ t: "rm", i: k, d: d }); });
      (S.tatami || []).forEach(function(o, i){ if (!o || !(o.part || o.fk === "flDoma")) return; var x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1);
        if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) c.push({ t: "fp", i: i, d: 1e6 + (x1 - x0) * (y1 - y0) / 1e6 }); });
    } catch(e){ warn("消しゴム（床の一部分・撤去）", e); }
    c.sort(function(a, b){ return a.d - b.d; });
    return c;
  }
  function remark59(){ if (last59 && tool === "grab" && !pdrag && !drag && !ed55) mark59(last59.pk, last59.nx, last59.p, true); }   /* 触って離しただけ＝光と名前を残す */
  function shape61(pk, p, col, rgb, g){   /* 物の形どおりに光らせる（間仕切り＝線、ドア・窓＝その幅、置いた物＝その四角、小さい物＝四角） */
    var st = { stroke: col, "stroke-width": 9, "stroke-opacity": ".55", "stroke-linecap": "butt", fill: "none", "vector-effect": "non-scaling-stroke" };
    try {
      if (pk.t === "p" || pk.t === "r"){ var q = (pk.t === "p" ? S.parts2D : S.tare)[pk.i]; if (q) S2("line", Object.assign({ x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2 }, st), g); }
      else if (pk.t === "k"){ var o = S.tenken[pk.i], ex = (typeof tkExt === "function") ? tkExt(o) : [300, 300]; S2("rect", { x: o.x - ex[0], y: o.y - ex[1], width: ex[0] * 2, height: ex[1] * 2, fill: "rgba(" + rgb + ",.18)", stroke: col, "stroke-width": 3, "vector-effect": "non-scaling-stroke" }, g); }
      else if (pk.t === "fp"){ var t1 = S.tatami[pk.i]; if (t1) S2("rect", { x: Math.min(t1.x0, t1.x1), y: Math.min(t1.y0, t1.y1), width: Math.abs(t1.x1 - t1.x0), height: Math.abs(t1.y1 - t1.y0), fill: "rgba(" + rgb + ",.14)", stroke: col, "stroke-width": 3, "vector-effect": "non-scaling-stroke" }, g); }
      else if (pk.t === "rm"){ var r1 = S.rm1039[pk.i]; if (r1 && r1.A && r1.B) S2("line", Object.assign({ x1: r1.A[0], y1: r1.A[1], x2: r1.B[0], y2: r1.B[1] }, st), g); }
      else if (pk.t === "o"){ var sa = S.sashes[pk.i], seg = hostSeg(sa.host), L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, ux = (seg[1][0] - seg[0][0]) / L, uy = (seg[1][1] - seg[0][1]) / L; S2("line", Object.assign({ x1: seg[0][0] + ux * sa.pos, y1: seg[0][1] + uy * sa.pos, x2: seg[0][0] + ux * (sa.pos + sa.w), y2: seg[0][1] + uy * (sa.pos + sa.w) }, st), g); }
      else { var c0 = p; if (pk.t === "lt"){ var l = S.lights[pk.i]; if (l) c0 = [l.x, l.y]; } else if (pk.t === "fx"){ var fp = fxPts().filter(function(z){ return z.i === pk.i; })[0]; if (fp && !fp.seg) c0 = [fp.x, fp.y]; else if (fp && fp.seg){ S2("line", Object.assign({ x1: fp.a[0], y1: fp.a[1], x2: fp.b[0], y2: fp.b[1] }, st), g); return; } }
        S2("rect", { x: c0[0] - 180, y: c0[1] - 180, width: 360, height: 360, fill: "rgba(" + rgb + ",.18)", stroke: col, "stroke-width": 3, "vector-effect": "non-scaling-stroke" }, g); }
    } catch(x){}
  }
  function mark59(pk, nx, p, keepOv){   /* つまんだ物を緑で光らせて、名前（と、もう一度触った時の次の候補） */
    if (!A || !pk) return;
    if (!keepOv) clearOv();
    var g = S2("g", {}); g.style.pointerEvents = "none"; shape61(pk, p, "#1F9D63", "31,157,99", g);
    say("「" + name59(pk) + "」をつまみました" + (nx ? "　違う時は、同じ所をもう一度触る→「" + name59(nx) + "」" : ""), true);
  }
  /* ---------- CAD-1048：［つかむ］（ピンセット）。触った物をつまんで、そのまま動かす（長押しなし） ---------- */
  /* CAD-1103（翔伍 12/14「掴んだらコントローラーもだしてほしい。微調整様に」）：つかんで離したら、その物の帯（十字で微調整）を出す。間仕切りの端の伸び縮みは今まで通り */
  var pk1103 = null;
  function band1103(pk){
    try { var K = window.KAKU3; if (!K || !pk || tool !== "grab") return;
      if (pk.t === "k") K.thing("tk", pk.i); else if (pk.t === "lt") K.thing("lt", pk.i); else if (pk.t === "fx") K.thing("fx", pk.i);
      else if (pk.t === "o") K.sash(pk.i); else if (pk.t === "p") K.part(pk.i); else if (pk.t === "r") K.tare(pk.i);
    } catch(e){ warn("つかんだ物の帯", e); }
  }
  function grabDown48(e, p){
    pk1103 = null;
    var cs5 = []; (S.parts2D || []).forEach(function(q5, i5){ var lp = Math.hypot(q5.x2 - q5.x1, q5.y2 - q5.y1) / pxmm(), re5 = Math.min(16, lp * 0.22);   /* 端の丸の当たり：短い壁は真ん中をつまめるように小さく */
      ["1", "2"].forEach(function(n){ var sp = scr55([q5["x" + n], q5["y" + n]]); if (sp && Math.hypot(e.clientX - sp[0], e.clientY - sp[1]) < re5) cs5.push({ i: i5, k: n }); }); });
    if (cs5.length){ try { if (window.SND1047) SND1047.play("tick"); } catch(x){} endStart55(cs5, e); return; }   /* CAD-1055：端の丸をつまんだ＝伸び縮み（丸が先。T字で端が重なる時は、動かした向きの壁） */
    var cl = cands59(p), pk = null;
    if (!cl.length){ last59 = null; say("動かしたい物（間仕切り・ドア・窓・置いた物）を触ってください"); return; }
    var again = last59 && Date.now() - last59.t < 3000 && Math.hypot(e.clientX - last59.x, e.clientY - last59.y) < 24;   /* 同じ所をもう一度触った＝次の候補 */
    var ix = 0; if (again){ var pv = last59.key, at = -1; cl.forEach(function(c, n){ if (key59(c) === pv) at = n; }); ix = at >= 0 ? (at + 1) % cl.length : 0; }
    pk = cl[ix]; last59 = { x: e.clientX, y: e.clientY, t: Date.now(), key: key59(pk), pk: pk, nx: cl.length > 1 ? cl[(ix + 1) % cl.length] : null, p: p };
    pk1103 = pk;
    mark59(pk, cl.length > 1 ? cl[(ix + 1) % cl.length] : null, p);
    try { if (window.SND1047) SND1047.play("tick"); } catch(x){}
    try { if (navigator.vibrate) navigator.vibrate(10); } catch(x){}
    if (pk.t === "p"){
      startPdrag(pk.i, p, e.pointerId); tk55 = null; pdragShow55(); mark59(pk, cl.length > 1 ? cl[(ix + 1) % cl.length] : null, p, true); return;
    }
    if (pk.t === "r"){ say("垂れ壁は、まだ［つかむ］で動かせません"); return; }
    var ro = pk.t === "o" ? S.sashes[pk.i] : recOf(pk.t, pk.i);
    drag = { id: e.pointerId, t0: pk.t, i: pk.i, nid: ro && ro.nid, x: e.clientX, y: e.clientY, t: Date.now(), moved: false, W: wallsNow(), to: null, p0: p, g48: true }; tk55 = null;
  }
  function putInk(){ if (ink) ink.el.setAttribute("points", ink.pts.map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ")); }
  function cancelInk(){ live57off(); if (!ink) return; try { ink.el.remove(); } catch(x){} ink = null; }
  function selNow(){ try { var z = zumen(); return z ? z.selected() : null; } catch(e){ return null; } }

  /* ===== 4. 描き足す（今の描き足すと同じ計算） ===== */
  function po(){ try { return S.po ? [+S.po[0] || 0, +S.po[1] || 0] : [0, 0]; } catch(e){ return [0, 0]; } }
  function finishAdd(P){
    if (!appOk()) return { ok: false, why: "no-app" };
    var K = kt(), o = po(), q = P.map(function(p){ return [p[0] - o[0], p[1] - o[1]]; }), mm = pxmm(), a, r;
    try { a = K.analyze(q, 24 * mm); } catch(e){ warn("analyze", e); a = null; }
    if (!a) return { ok: false, why: "small" };
    if (a.bad){ say("コの字か四角で描いてください"); return { ok: false, why: "bad" }; }
    a.pull = 110;   /* CAD-1058：間仕切りと同じく、角に吸い付くのは近い時だけ（離れていれば 227.5 の目） */
    try { r = K.applyShape(S.edges.map(function(x){ return Object.assign({}, x); }), a, 28 * mm); } catch(e){ warn("applyShape", e); r = { ok: false, msg: "形をうまく作れませんでした" }; }
    if (!r || !r.ok){ say((r && r.msg) || "形をうまく作れませんでした"); return { ok: false, why: "shape" }; }
    prev = r; prevRev = rev(); drawPrev(); refresh();
    say((r.mode === "add" ? "増える " : "切り取る ") + fmtN(r.w) + " × " + fmtN(r.h) + "　よければ OK", true);
    return { ok: true, mode: r.mode, w: r.w, h: r.h };
  }
  function drawPrev(){
    if (!A || !prev) return; clearOv();
    var o = po(), R = prev.rect, col = prev.mode === "add" ? ADD : CUT;
    S2("rect", { x: R.x0 + o[0], y: R.y0 + o[1], width: R.x1 - R.x0, height: R.y1 - R.y0, fill: "rgba(" + col + ",.35)" });
    S2("polygon", { points: prev.loop.map(function(p){ return (p[0] + o[0]) + "," + (p[1] + o[1]); }).join(" "), fill: "none", stroke: "#111", "stroke-width": 2, "stroke-linejoin": "miter", "vector-effect": "non-scaling-stroke" });
  }
  function ok(){   /* 今の描き足すの OK と同じ手順 */
    if (!prev || !appOk() || prevRev !== rev()) { dropPrev(); refresh(); return { ok: false }; }
    var r = prev, dr = 0; prev = null;
    try {
      pushUndo();
      dr = kt().remap97(S.edges, r);
      S.edges = r.edges;
      if (typeof resetPV === "function") resetPV();
      if (typeof solve === "function") solve();
      if (typeof save === "function") save();
      if (typeof go === "function") go(2);
    } catch(e){ warn("描き足すOK", e); say("描き足せませんでした。戻すで元に戻せます"); return { ok: false }; }
    var keep = tool; tool = ""; dropPrev(); refresh();
    try { var z = zumen(); if (z) z.open(); } catch(e2){}
    tool = keep; refresh();
    say(dr ? "描き足しました（なくなった壁の建具 " + dr + " 件は外しました）" : "描き足しました");
    return { ok: true, dropped: dr };
  }

  /* ===== 5. 消しゴム（今の消しゴムと同じ計算） ===== */
  function finishEra(P){
    if (!appOk()) return { ok: false, why: "no-app" };
    if (P.length < 6){ say("消したい所を、指でなぞってください"); return { ok: false, why: "short" }; }
    var r = null; try { r = eraFromStroke(P); } catch(e){ warn("eraFromStroke", e); }
    if (!r){ say("もう少し大きくなぞってください"); return { ok: false, why: "small" }; }
    var b0 = bbox(), w = Math.min(r.x1, b0.x1) - Math.max(r.x0, b0.x0), h = Math.min(r.y1, b0.y1) - Math.max(r.y0, b0.y0), res;
    try { res = eraseRect(r); } catch(e){ warn("eraseRect", e); res = "消せませんでした"; }
    if (typeof res === "string"){ say(res); return { ok: false, why: "msg", msg: res }; }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    try { var z = zumen(); if (z) z.open(); } catch(e2){}
    refresh();
    say(fmtN(w) + "×" + fmtN(h) + " を消しました。違ったら戻すで戻せます" + (res && res.dropped ? "（消えた壁の窓・ドア " + res.dropped + "個は外しました）" : ""));
    return { ok: true, w: w, h: h, dropped: (res && res.dropped) || 0 };
  }


  /* ===== 5a2. CAD-780：間仕切りの位置・長さを数字や端の丸で（k3 の帯の［位置］［長さ］と端の丸から呼ぶ） ===== */
  function axisOf(q){ return Math.abs(q.y1 - q.y2) < 1 ? "h" : (Math.abs(q.x1 - q.x2) < 1 ? "v" : ""); }
  function movePartBy(q, d){
    if (!q || (S.parts2D || []).indexOf(q) < 0 || !axisOf(q) || !(Math.abs(d) >= 1)) return { ok: false };
    pdrag = { id: null, q: q, p0: [0, 0], horiz: axisOf(q) === "h", d: d }; return endPdrag(true);
  }
  /* 位置の物差し：左（横向きの壁は上）にある、並んだ壁の芯。外壁と、範囲が重なる間仕切りの中で一番近い物 */
  function partRef(q){
    var ax = axisOf(q); if (!ax) return null; var h = ax === "h", c = h ? q.y1 : q.x1;
    var a0 = h ? Math.min(q.x1, q.x2) : Math.min(q.y1, q.y2), a1 = h ? Math.max(q.x1, q.x2) : Math.max(q.y1, q.y2), best = null;
    function cand(v, s0, s1){ if (v < c - 1 && Math.min(s1, a1) - Math.max(s0, a0) > 1 && (best === null || v > best)) best = v; }
    var P = pts(); for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; if (h ? Math.abs(a[1] - b[1]) < 1 : Math.abs(a[0] - b[0]) < 1) cand(h ? a[1] : a[0], Math.min(h ? a[0] : a[1], h ? b[0] : b[1]), Math.max(h ? a[0] : a[1], h ? b[0] : b[1])); }
    (S.parts2D || []).forEach(function(r){ if (r === q || axisOf(r) !== ax) return; cand(h ? r.y1 : r.x1, Math.min(h ? r.x1 : r.y1, h ? r.x2 : r.y2), Math.max(h ? r.x1 : r.y1, h ? r.x2 : r.y2)); });
    return best === null ? null : { base: best, cur: c, d: c - best, lab: h ? "上の壁から" : "左の壁から" };
  }
  /* 端の名前（縦の壁＝上の端・下の端、横の壁＝左の端・右の端）と、動かす方の端（壁につながっていない方） */
  function endTouch(q, k){
    var x = q["x" + k], y = q["y" + k], P = pts(), i;
    for (i = 0; i < P.length; i++){ if (segD(x, y, P[i], P[(i + 1) % P.length]) < 2) return true; }
    return (S.parts2D || []).some(function(r){ return r !== q && segD(x, y, [r.x1, r.y1], [r.x2, r.y2]) < 2; });
  }
  function partEnds(q){
    var ax = axisOf(q); if (!ax) return null; var h = ax === "h", k1first = h ? q.x1 <= q.x2 : q.y1 <= q.y2;
    var nm = {}; nm[k1first ? "1" : "2"] = h ? "左の端" : "上の端"; nm[k1first ? "2" : "1"] = h ? "右の端" : "下の端";
    var t1 = endTouch(q, "1"), t2 = endTouch(q, "2"), free = (t1 && !t2) ? "2" : (!t1 && t2) ? "1" : (k1first ? "2" : "1");
    return { names: nm, free: free, len: Math.round(Math.hypot(q.x2 - q.x1, q.y2 - q.y1)) };
  }
  /* 端の丸を動かす先：近くの直角の壁の芯に吸い付く。無ければ 227.5 の目 */
  function snapEnd(q, k, raw){
    var ax = axisOf(q); if (!ax) return raw; var h = ax === "h", line = h ? q.y1 : q.x1, best = null, bd = Math.max(120, 18 * pxmm());
    function cand(v, s0, s1){ if (line >= s0 - 1 && line <= s1 + 1 && Math.abs(v - raw) < bd){ bd = Math.abs(v - raw); best = v; } }
    var P = pts(); for (var i = 0; i < P.length; i++){ var a = P[i], b = P[(i + 1) % P.length]; if (h ? Math.abs(a[0] - b[0]) < 1 : Math.abs(a[1] - b[1]) < 1) cand(h ? a[0] : a[1], Math.min(h ? a[1] : a[0], h ? b[1] : b[0]), Math.max(h ? a[1] : a[0], h ? b[1] : b[0])); }
    (S.parts2D || []).forEach(function(r){ if (r === q || !axisOf(r) || axisOf(r) === ax) return; cand(h ? r.x1 : r.y1, Math.min(h ? r.y1 : r.x1, h ? r.y2 : r.x2), Math.max(h ? r.y1 : r.x1, h ? r.y2 : r.x2)); });
    if (best !== null) return best;
    var bb = bbox(); return (typeof gSnap === "function") ? gSnap(raw, h ? bb.x0 : bb.y0) : Math.round(raw / 227.5) * 227.5;
  }
  /* 端を c（横の壁は x、縦の壁は y）へ。ドア・窓は今の場所のまま。外壁の外・ドアが外れる長さは止めて理由を出す */
  function setPartEnd(q, k, c){
    var ax = axisOf(q), j = (S.parts2D || []).indexOf(q); if (!ax || j < 0) return { ok: false };
    var h = ax === "h", o = k === "1" ? "2" : "1", key = (h ? "x" : "y") + k, other = q[(h ? "x" : "y") + o];
    if (Math.abs(c - q[key]) < 1) return { ok: false, same: true };
    if (Math.abs(c - other) < 100){ say("間仕切りは100mmより短くできません"); return { ok: false, why: "short" }; }
    var P = pts(), test = h ? [c, q.y1] : [q.x1, c];
    if (!inPoly(test, P) && edgeDist(test, P) > 5){ say("外壁の外までは伸ばせません"); return { ok: false, why: "out" }; }
    var L0 = Math.hypot(q.x2 - q.x1, q.y2 - q.y1) || 1, ux = (q.x2 - q.x1) / L0, uy = (q.y2 - q.y1) / L0, sx = q.x1, sy = q.y1;
    var keep = (S.sashes || []).filter(function(sa){ return sa.host && sa.host.t === "p" && sa.host.i === j && typeof sa.pos === "number"; }).map(function(sa){ return [sa, sx + ux * sa.pos, sy + uy * sa.pos]; });
    var nq = { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2 }; nq[key] = c;
    var L1 = Math.hypot(nq.x2 - nq.x1, nq.y2 - nq.y1) || 1, vx = (nq.x2 - nq.x1) / L1, vy = (nq.y2 - nq.y1) / L1;
    var np = keep.map(function(t){ return Math.round(((t[1] - nq.x1) * vx + (t[2] - nq.y1) * vy) / 2.5) * 2.5; });
    if (keep.some(function(t, n){ return np[n] < -1 || np[n] + (t[0].w || 0) > L1 + 1; })){ say("ドア・窓が付いているので、そこまでは縮められません（先にドア・窓を動かしてください）"); return { ok: false, why: "sash" }; }
    try { pushUndo(); q[key] = c; keep.forEach(function(t, n){ t[0].pos = Math.max(0, Math.min(L1 - (t[0].w || 0), np[n])); }); save(); if (typeof drawPlan === "function") drawPlan(); touch(q.nid); }
    catch(e){ warn("間仕切りの長さ", e); return { ok: false }; }
    say("間仕切りの長さを " + Math.round(L1).toLocaleString("ja-JP") + "mm にしました（戻すで戻せます）");
    return { ok: true, len: L1 };
  }
  /* ===== 5a3. CAD-780：緑の点（window.__dot780＝k3 がタップした所に置く）。置く物を選んだら、まず点の所に置く ===== */
  function dotFits(where){
    if (!spec) return false;
    if (!spec.put) return where === "wall";   /* ドア・窓は壁だけ */
    try { var G = window.KOHO ? KOHO.all(where) : []; return G.some(function(g){ return (g[1] || []).some(function(it){ return it[0] === spec.put && it[1] === spec.k; }); }); } catch(e){ return true; }
  }
  function dotPlace(){
    var D = window.__dot780; if (!D || !D.p || !spec || tool !== "put") return null;
    window.__dot780 = null;
    if (Date.now() - (D.t || 0) > 30 * 60 * 1000) return null;
    if (!dotFits(D.where)){ say(spec.label + "は" + (D.where === "wall" ? "壁" : "床・天井") + "に付ける物ではありません。置きたい所をタップしてください"); return { ok: false, why: "type" }; }
    var r = null; try { r = window.KAKU2.placeAt(D.p[0], D.p[1]); } catch(e){ warn("緑の点に置く", e); }
    if (r && r.ok) say(spec.label + "を緑の点の所に置きました。続けてタップすると同じ物を置けます（終わる時は［やめる］）");
    else if (!(r && (r.why === "clash" || r.why === "msg"))) say(spec.label + "は緑の点の所に置けません：" + (window.WHY724 ? WHY724(r && r.why) : "その場所には置けません") + "。置きたい所をタップしてください");
    return r || { ok: false };
  }

  /* ===== 5a. CAD-777：道具を持ったままの2本指（拡大・縮小・移動）。図面の今の拡大（ZUMEN.view）を直接動かす ===== */
  var pinch = null;
  function pinchStart(a, b){ var A1 = downs[a], B1 = downs[b]; if (!A1 || !B1) return; var d0 = Math.hypot(A1[0] - B1[0], A1[1] - B1[1]); pinch = { a: a, b: b, d: d0, d0: d0, z: false, m: [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2] }; }
  function pinchMove(){
    var A1 = downs[pinch.a], B1 = downs[pinch.b]; if (!A1 || !B1) return;
    var z = zumen(), vb = z && z.view(), s = plan(); if (!vb || !s) return;
    var r = s.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return;
    var d2 = Math.hypot(A1[0] - B1[0], A1[1] - B1[1]), m2 = [(A1[0] + B1[0]) / 2, (A1[1] + B1[1]) / 2];
    var k = Math.max(vb[2] / r.width, vb[3] / r.height), P = toPlan({ clientX: pinch.m[0], clientY: pinch.m[1] }); if (!P) return;
    if (!pinch.z && pinch.d0 > 0 && Math.abs(d2 / pinch.d0 - 1) > .08){ pinch.z = true; pinch.d = d2; }   /* CAD-818：8%までは動かすだけ */
    var f = (pinch.z && pinch.d > 0 && d2 > 0) ? pinch.d / d2 : 1, big = 20000;
    try { var Q = pts(), xs = Q.map(function(q){ return q[0]; }), ys = Q.map(function(q){ return q[1]; }); big = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) * 2.5 + 3000; } catch(x){}
    var nw = Math.min(Math.max(vb[2] * f, 600), big); f = nw / vb[2];
    var nv = [P[0] - (P[0] - vb[0]) * f, P[1] - (P[1] - vb[1]) * f, nw, vb[3] * f];
    nv[0] -= (m2[0] - pinch.m[0]) * k * f; nv[1] -= (m2[1] - pinch.m[1]) * k * f;
    z.view(nv, true); pinch.d = d2; pinch.m = m2;
  }

  /* ===== 5b. CAD-774：壁を描く（中＝間仕切り／外へはみ出す＝外形を広げる）と、消しゴム（なぞる＝その所だけ／タップ＝丸ごと） ===== */
  function inPoly(p, P){ var c = false, i, j; for (i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function edgeDist(p, P){ var n = P.length, b = Infinity, i; for (i = 0; i < n; i++) b = Math.min(b, segD(p[0], p[1], P[i], P[(i + 1) % n])); return b; }
  function finishWall(P){
    if (!appOk()) return { ok: false, why: "no-app" };
    if (!P || P.length < 2) return { ok: false, why: "short" };
    var poly = pts(), tol = Math.max(150, 14 * pxmm()), out = 0, dmin = Infinity, i, d;
    for (i = 0; i < P.length; i++){ d = edgeDist(P[i], poly); if (d < dmin) dmin = d; if (!inPoly(P[i], poly) && d > tol) out++; }
    if (out / P.length < 0.2) return finishPart(P);   /* ほとんど家の中＝間仕切り（壁の線の少し外から描き始めても間仕切り） */
    if (out === P.length && dmin > tol * 2){ say("外形から離れた所には描けません。外形の線から、外へはみ出すように描いてください"); return { ok: false, why: "apart" }; }
    var pp = null; try { pp = kt().polyOf(S.edges); } catch(e){} if (!pp || pp.gap > 1){ say("図面が閉じていません"); return { ok: false, why: "open" }; }
    if ((S.edges || []).some(function(e){ return e && e.d === "A"; })){ say("斜めの壁がある外形は、まだ外へ描き足せません。［描き直す］で外形ごとなぞり直してください"); return { ok: false, why: "diag" }; }   /* CAD-783：次の段で対応 */
    return finishAdd(P);   /* 外へはみ出した＝外形を広げる（今の描き足すと同じ計算。予告を見て OK） */
  }
  function finishEra2(P){
    if (!appOk()) return { ok: false, why: "no-app" };
    if (!P || P.length < 6){ say("消したい所を、指でなぞってください（タップなら丸ごと消えます）"); return { ok: false, why: "short" }; }
    var poly = pts(), parts = S.parts2D || [], dO = [], dP = [], f = null;
    try { f = HB.__eraParts128; } catch(e){}
    P.forEach(function(q){ dO.push(edgeDist(q, poly)); var b = Infinity; parts.forEach(function(s){ b = Math.min(b, segD(q[0], q[1], [s.x1, s.y1], [s.x2, s.y2])); }); dP.push(b); });
    function med(a){ var s2 = a.slice().sort(function(x, y){ return x - y; }); return s2[s2.length >> 1]; }
    if (typeof f === "function" && parts.length && med(dP) < med(dO) && med(dP) < 400){   /* なぞったのが間仕切りの上＝その所の間仕切りだけ消す */
      var r = false; try { r = f(P); } catch(e){ warn("消しゴム（間仕切り）", e); }
      if (r){ try { var z = zumen(); if (z) z.open(); } catch(e2){} refresh(); say("なぞった所の間仕切りを消しました（戻すで戻せます）"); return { ok: true, part: true }; }
    }
    if ((S.edges || []).some(function(e){ return e && e.d === "A"; })){ say("斜めの壁がある外形は、まだ消しゴムで形を変えられません。［描き直す］で外形ごとなぞり直してください"); return { ok: false, why: "diag" }; }   /* CAD-783：次の段で対応 */
    return finishEra(P);   /* 外形をなぞった＝その所を外形から消す（今の消しゴムと同じ計算） */
  }
  var hiEl = null;
  function hiOff(){ if (hiEl){ try { hiEl.remove(); } catch(x){} hiEl = null; } }
  /* CAD-1061（翔伍 12/09「消しゴムも！」）：［つかむ］と同じ。触った時に消える物を赤く光らせて名前を出す（壁の線の上なら壁が先）。
     離すと消える。違った時は同じ所をもう一度触る＝今のを戻して、次の候補を消す */
  var last61 = null;
  function era61Down(e, p){
    var again = last61 && last61.n > 1 && Date.now() - last61.t < 3000 && Math.hypot(e.clientX - last61.x, e.clientY - last61.y) < 24;
    if (again){ var ub = document.getElementById("undoBtn"); try { if (ub && !ub.disabled) ub.click(); } catch(x){} refresh(); }   /* 同じ所をもう一度＝前に消したのを先に戻す（候補の顔ぶれが元に戻る） */
    var cl = cands59(p);
    if (!cl.length){ last61 = null; hiOn(p); return; }
    var ix = again ? (last61.ix + 1) % cl.length : 0;
    tapK.c61 = { cl: cl, ix: ix, again: !!again, p: p };
    hiOn(p, cl[ix]);
    say((again ? "前のを戻して、" : "") + "「" + name59(cl[ix]) + "」を消します（離すと消える）" + (cl.length > 1 ? "　違う時は、同じ所をもう一度触る→「" + name59(cl[(ix + 1) % cl.length]) + "」" : ""), true);
  }
  function era61Up(e, k){
    var c = k.c61, pk = c.cl[c.ix];
    setTimeout(function(){ try { var z = zumen(); if (z) z.select(k.sel); } catch(x){} }, 0);
    var r = delThing(pk); refresh();
    last61 = { x: e.clientX, y: e.clientY, t: Date.now(), ix: c.ix, n: c.cl.length };
    say("「" + name59(pk) + "」を消しました" + (c.cl.length > 1 ? "　違う時は、同じ所をもう一度触る→戻して「" + name59(c.cl[(c.ix + 1) % c.cl.length]) + "」を消す" : "（戻すで戻せます）"), true);
    return r;
  }
  function hiOn(p, pkGiven){
    hiOff(); if (!A || !p) return;
    var pk = pkGiven || null; if (!pk) try { pk = thingAt(p); } catch(x){}
    var g = document.createElementNS(NS, "g"), st = { stroke: "#C62828", "stroke-width": 10, "stroke-opacity": ".55", "stroke-linecap": "round", fill: "none", "vector-effect": "non-scaling-stroke" };
    if (pk) shape61(pk, p, "#C62828", "198,40,40", g);   /* CAD-1061：丸をやめて、物の形どおりに */
    else { var i = edgeAt(p); if (i < 0) return; var P0 = pts(), a = P0[i], b = P0[(i + 1) % P0.length]; S2("line", Object.assign({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, st), g); }
    A.ov.appendChild(g); hiEl = g;
  }

  /* ===== 5c0. 置く：何を置くか（大きいボタン。選んだら閉じる） ===== */
  var PUTS = [
    ["照明", [["lt", "down", "ダウンライト（DL）"], ["lt", "ceil", "シーリング（CL）"], ["lt", "rail", "ライティングレール"], ["fx", "pendant", "ペンダントライト"], ["fx", "spot", "スポットライト"], ["fx", "duct", "ダクトレール"], ["kan", "kan", "間接照明"], ["fx", "sconce", "壁付け照明"]]],
    ["電気", [["fx", "aircon", "エアコン（室内機）"], ["fx", "outlet", "コンセント"], ["fx", "usb", "USBコンセント"], ["fx", "switch", "スイッチ"], ["fx", "dimmer", "調光スイッチ"], ["fx", "sensor", "人感センサー"], ["fx", "tv", "テレビ端子"], ["fx", "lan", "LAN端子"], ["fx", "doorphone", "テレビドアホン"], ["fx", "panel", "分電盤"], ["fx", "alarm", "火災警報器"], ["tk", "acout", "エアコン用コンセント（天井）"]]],
    ["壁の仕上げ", [["fx", "accent", "アクセントクロス"], ["fx", "board", "板張り"], ["fx", "tile", "タイル仕上げ"], ["fx", "eco", "エコカラット"], ["fx", "kpanel", "キッチンパネル"], ["fx", "shikkui", "漆喰"], ["fx", "waist", "腰壁"], ["fx", "under", "下地補強"], ["fx", "demo", "壁の一部を剥がす"]]],
    ["造作", [["fx", "niche", "ニッチ"], ["fx", "kuri", "くりぬき"], ["fx", "counter", "カウンター"], ["fx", "cshelf", "カウンター棚"], ["fx", "shelf", "可動棚"], ["fx", "pipe", "ハンガーパイプ"], ["fx", "mirror", "姿見"], ["tk", "makura", "枕棚"], ["tk", "chudan", "中段棚"]]],
    ["窓まわり", [["fx", "rod", "カーテンレール"], ["fx", "curtbox", "カーテンボックス"], ["fx", "roll", "ロールスクリーン"], ["fx", "blind", "ブラインド"]]],
    ["小物", [["fx", "rail", "手すり"], ["fx", "towel", "タオル掛け"], ["fx", "paper", "紙巻器"], ["fx", "coat", "コート掛け"], ["fx", "hanger", "室内物干し"], ["fx", "picrail", "ピクチャーレール"], ["fx", "tvwall", "壁掛けテレビ"]]],
    ["設備", [["tk", "kitchen", "キッチン"], ["tk", "senmen", "洗面化粧台"], ["tk", "wc", "便器"], ["tk", "bath", "浴槽"], ["tk", "tearai", "手洗い"], ["tk", "geta", "下駄箱"], ["tk", "senpan", "洗濯機パン"], ["tk", "stair", "階段"],
             ["tk", "floor", "床下点検口"], ["tk", "yukaten", "床下点検口（大）"], ["tk", "ceil", "天井点検口"], ["tk", "yukashu", "床下収納庫"], ["tk", "pillar", "独立柱"], ["tk", "dansa", "段差解消・敷居撤去"]]]
  ];
  function choosePut(){
    if (!A || !usable()) return false;
    var mb = document.getElementById("mbox"), md = document.getElementById("modal"); if (!mb || !md) return false;
    off(true);
    var B = "min-height:52px;border:1.5px solid var(--line,#DCE3EB);border-radius:10px;background:#fff;font:inherit;font-size:15px;font-weight:800;color:var(--ink,#18202A)";
    var h = '<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">置く</h3><button class="btn sub" id="k2PutNoTop" type="button" style="flex:none;width:52px;min-width:52px">×</button></div><button type="button" data-omakase618="1" id="k2Omakase813" style="width:100%;min-height:58px;margin:8px 0 4px;border:2px solid #B8923F;border-radius:12px;background:#FFFAF0;font:inherit;color:#382E24;text-align:left;padding:8px 14px;line-height:1.35"><span style="font-size:16px;font-weight:900">おまかせで置く</span><br><span style="font-size:12px;font-weight:700;color:#6B5B45">ドア・窓・設備・照明・電気を、部屋から予想してまとめて置きます</span></button><button type="button" data-k2p="sash" style="' + B + ';width:100%;margin:10px 0">ドア・窓</button>';
    PUTS.forEach(function(gp){ h += '<div class="sub2" style="margin:8px 2px 4px">' + gp[0] + '</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">' + gp[1].map(function(it){ return '<button type="button" data-k2p="' + it[0] + ':' + it[1] + '" style="' + B + '">' + it[2] + "</button>"; }).join("") + "</div>"; });
    h += '<div class="row" style="margin-top:10px"><button class="btn sub" id="k2PutNo" type="button">×</button></div>';
    mb.innerHTML = h; md.hidden = false;
    document.getElementById("k2PutNo").onclick = function(){ md.hidden = true; };
    document.getElementById("k2PutNoTop").onclick = function(){ md.hidden = true; };
    document.getElementById("k2Omakase813").onclick = function(){ md.hidden = true; };   /* CAD-813：おまかせ（CAD-618）を置くの一番上に。押すと開く仕組みは CAD-618 のまま（data-omakase618） */
    Array.prototype.forEach.call(mb.querySelectorAll("[data-k2p]"), function(b){
      b.onclick = function(){
        var v = b.dataset.k2p; if (v === "sash"){ chooseSpec(); return; }
        md.hidden = true; var p2 = v.split(":"), nm = b.textContent;
        spec = { put: p2[0], k: p2[1], label: nm }; tool = "put"; refresh(); pick2put();
      };
    });
    return true;
  }

  /* ===== 5c. ドア窓（選ぶ・置く・動かす・向き） ===== */
  /* CAD-710：ドア・窓は1画面に1つずつ決める（何を付ける → 開き方 → 大きさ）。どの画面にも［スキップ］＝標準のまま置ける。
     デザイン・メーカーは置いたあと建具をタップ→［カタログ］で。決まった形（spec）は今までと同じ形で渡す */
  var WZ = [
    { k: "ext", n: "玄関", icon: ["玄関", "シングル（片開き）"], open: [["シングル（片開き）", "片開き"], ["親子ドア", "親子"], ["引き戸 片引き", "引き戸（片引き）"], ["引き戸 2枚建", "引き戸（2枚）"]], cat: "玄関" },
    { k: "ext", n: "勝手口", icon: ["勝手口", "ドア"], open: [["ドア", "ドア"]], cat: "勝手口" },
    { k: "door", n: "室内ドア", icon: ["室内ドア", "片開き"], open: [["片開き", "開き戸"]], cat: "室内ドア" },
    { k: "hiki", n: "引き戸", icon: ["室内ドア", "片引き戸"], open: [["片引き戸", "片引き"], ["引違い戸", "引違い"], ["片引き戸（上吊り）", "上吊り"]], cat: "室内ドア" },
    { k: "closet", n: "クローゼット", icon: ["クローゼット", "折れ戸 2枚"], open: [["折れ戸 2枚", "折れ戸 2枚"], ["折れ戸 4枚", "折れ戸 4枚"]], cat: "クローゼット" },
    { k: "win", n: "窓", icon: ["腰窓", "16511"], open: [["腰窓", "腰窓"], ["掃き出し", "掃き出し"], ["小窓", "小窓"], ["FIX", "FIX（開かない）"]], cat: null },
    { k: "shut", n: "シャッター", icon: ["シャッター", "手動"], open: [["手動", "手動"], ["電動", "電動"], ["オーバースライダー", "オーバースライダー"]], cat: "シャッター" },
    { k: "open", n: "開口（建具なし）", icon: ["開口", "建具なし"], open: [["建具なし", "建具なし"]], cat: "開口" }
  ];
  function wzRows(g, o){ return SASH.map(function(x, j){ return [x, j]; }).filter(function(q){ var x = q[0]; return g.cat ? (x.cat === g.cat && x.name === o) : x.cat === o; }); }
  /* CAD-711：触った壁で出す物を絞り、部屋で並びを予測する（外壁＝玄関・勝手口・窓・シャッター・開口／間仕切り＝室内ドア・引き戸・クローゼット・開口）。
     開き方の並びも部屋で替える（リビングの窓は掃き出し、トイレ・洗面・浴室は小窓、寝室・洋室は腰窓）。外の帯から開いた時は全部出す */
  function wzList(ctx){
    var by = function(n){ return WZ.filter(function(g){ return g.n === n; })[0]; }, cl = function(g, o){ var c = {}; for (var k in g) c[k] = g[k]; if (o) c.open = o; return c; };
    if (!ctx || !ctx.where) return ["室内ドア", "引き戸", "窓", "玄関", "勝手口", "クローゼット", "シャッター", "開口（建具なし）"].map(by);   /* 場所が決まっていない時：よく使う順（スキップ＝室内ドア） */
    var rm = String(ctx.room || ""), L;
    if (ctx.where === "part"){
      L = /洋室|寝室|子供|和室|納戸/.test(rm) ? ["室内ドア", "クローゼット", "引き戸", "開口（建具なし）"] : /トイレ|洗面|脱衣|浴/.test(rm) ? ["室内ドア", "引き戸", "開口（建具なし）"] : /玄関|廊下|ホール/.test(rm) ? ["室内ドア", "引き戸", "開口（建具なし）", "クローゼット"] : ["室内ドア", "引き戸", "クローゼット", "開口（建具なし）"];
      if (/トイレ|洗面|脱衣|浴/.test(rm)) return L.map(by);
      return L.map(by);
    }
    var win = by("窓"), wo = win.open.slice();
    var pri = /リビング|LDK|居間|ダイニング/.test(rm) ? "掃き出し" : /トイレ|洗面|脱衣|浴|階段|廊下|玄関/.test(rm) ? "小窓" : "腰窓";
    wo.sort(function(a, b){ return (b[0] === pri) - (a[0] === pri); });
    win = cl(win, wo);
    L = /玄関|ホール/.test(rm) ? ["玄関", win, "勝手口", "開口（建具なし）"] : /台所|キッチン|勝手|洗面|脱衣/.test(rm) ? [win, "勝手口", "玄関", "開口（建具なし）"] : /車庫|ガレージ|倉庫/.test(rm) ? ["シャッター", win, "開口（建具なし）", "勝手口"] : [win, "玄関", "勝手口", "シャッター", "開口（建具なし）"];
    return L.map(function(x){ return typeof x === "string" ? by(x) : x; });
  }
  function wzIcon(c, n){ try { return sashIcon(c, n) || ""; } catch(e){ return ""; } }
  /* CAD-775：［何を付けますか］の絵を写真調に（チャットくん作 CAD-buttons-2・192px WebP。開口だけ CAD-773 の絵）。無い名前は今までの線画 */
  var WZPIC = {"室内ドア": "data:image/webp;base64,UklGRoQFAABXRUJQVlA4IHgFAABQJgCdASrAAMAAPmEwkUYkIyGhKVQ6IIAMCWduKM4RGfVzswRdfr5cdEG4OrinjagNG+dLEet0z3uSotzzbrewA/iWdFKKfBJb5WH+a5ozr9sh5xP0EreIqIkn8foWnJkz5n2CFHvQON4sypjkhMUbizJDrzmJCuI+IIf12SVF6eN7mI9tP0moHEFOC3+WTJ774kqPS1DsmUhbUhBEMkPQur2rHbx5NpJIQrKOX5SQ12fULKRbUKo69pOHjltonAA4Mj7B/i6bkPxSejxpUHRoyfWudaO8y/zvwVETLlcoqopsnZ1bKydpPks6t6TSIyJ2OPuPhZpXBT2SLcxFzmrNcdzdrsv6dO1jJlVfju54DtaQld4GC0zoI0VdkcKSCcEDo7FkVX3Ekh0STX3v020k0+dNSJ0n+PuoSuAA/vrOp3Oal4QjhRUG5xlOdKuSWth8+0iE9BtIXjzXsBW2PSItbvyCaCJivGq8Y6xsflMQGVb29FWiTVAHwey0S7HGUE16DElZyteYF8rr2i+fILpUs/zqzIv7ixNf2d/wxWvZ+vZZP7A9GiFpCalbmnKaR9X1qtugpi4L7y1VgEkGfRTEypPbcbLJghDjGnYIbAbCfh6tf/BDvKCJExuszZIdGrfUyidMq7rIPWY5m+qBgKkRDfenPiVqhyytkHyrbfLfxL+YWHDbchj7YDaEbCrmqfHKrwONjcwo8vJeTzDbOZOHIWJq+CU+xPOCG2x3jlnvCsNJEIJ/5kI2lUYOwXxMQTisZ+gRXz/Lmf5iLjxxeRTiaGYeKym8z/awqH+QoN7EF2MI1p+YM4mAXfZxELFdJ3dtK44c6N/hiV0j9oCPA+bCEPim4MjHybFHJHrLjDP/NwmthHKh2gOM5+opd6+4v2w2kntxFivQAOMcVbWk238fGXUlz3LzdIly8VnHyKaM1PWnGdl3oXVsNrn8GxNUcaiTZx8K/m0EgvU8jr4kJMdgPmeQxXzKN88LHcxGoqfz4PFXgMHYKrLXFF1aYNurkyMHLAs6McEtdjWaDkVbIhwAD0CjXavJQAqqkYg/Ghq6YrcjwFd3ASf1qtbqdasBIzC87GuqeWcLAtI0z/7vZUDb55dc0WOoZYW4XCZXpraRrV/WQPcBAMbKhT2RE44XZddsSZBeV7VaD2Zc9Ox4srj+qst1rVLtj/e/l6Ha9SxKHiH/GlBRVZf221mt9WvbLvzyFBtivOu1BRTEF59c66v1uqdlLCeZ9g9yxWLEfNqdm027M7zMFIJMZ7WEUw6AdrlwJir1UFMNZf069wBnGenCm9gepmHfFPhZ1sAKZYMLrzlA3gdh8KFXpKqSJI41PO7xG6TITeteiyD0LVL5DE3VIFcQu8U2U8y6Y5lmWHcTj9F1pyb61zEhKswwgAKmtsmg58DFd9HHr1mEW/yoBrTxIhAODAVJjDD+WqsV+j3VvuxwkTB+seMGhyprrixheCjL72LMkT+OA65vwuBttbbLV1tFJZaex8gDe2xc85JeYPE0E1UyOjiUtn18NmBQbAWveYWTvV+MSap9tAaBhuFeyFN0OuWkzOOlRqKecFwtGUDtRrFufBvzfJ5MSic4SqB3xezfRrLnuFm/fMlKCpnpZLmbH9bIntneATpMXRQXOSLJjEftdHMhbnfTGo3bqQUOBHUEo1kQEdNqkqiXw18O2lTL+1uquqY9v5SeyVWIAEgd3JjPDIHoFjjQpKJCv0Y/IAjCbZ4x9zhQPNMdK6u+LxktR/JMZt1xDJq6BN+xSECVnfLSSds0dBB5bFNvf0yjtOXWbjJDRkJheTxKAMi1iMmDsZwHkh8PaKooGJL7BPK9iM722nH+TF4Px3H9+R7A4DZsAAAAAA==","引き戸": "data:image/webp;base64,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","窓": "data:image/webp;base64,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","玄関": "data:image/webp;base64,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","勝手口": "data:image/webp;base64,UklGRsoHAABXRUJQVlA4IL4HAAAQLACdASrAAMAAPmEulUYkIqKhKBTquIAMCWludbAOREBS+tGXx7/r3s21D9O38A6POx/7XuMx47jQr9b656O15yc1nAp/Jv936qdxj6gn8V/rH66e0Dpqfn/QANaVS1wnJoFK2LQUuZGa1NDm49eonGfe1KufUFq6IxKfmZlR77tQHNqab0TQLwWl+IPy1cLb2qYzxuEMrOFxWVm6bF06eVO8HR7UPfQLgfL3Y/gI8dhikDjyftYviE5fraxoz4seeAxVi3upIHu4OxfpvhPPKDbKFkAoyZrVs2dvY83xqsNU4NIHrJOnwyOacESoAS7J7i8icx9RSZCO2oEDrgay+lIsCeHzdfNal4vBM33fgpmcUaOEOlaLYl3rICSeWLx057rdox1u+CrszT+3unhVchLudJhHrFVpUFlasbox3cbzksXwFQcKR61v4j5fCbrNtUAUQbnVIi8PZj+aevkdQxWJ/C5u2Q4AAP77yWvvbTKjrd8MiQwQrayfG38ctSyq+OUd/49tHwe/qag1DmJPMiP8CxkbveH7bc2u2TQWk0+PP+EbSlbvn/HIJGsHtRRFM/3+DvRv7oZMkj9A2JSkB+qkMoVStyh8ZFyhht/QfKJGweJeD3L4+cFDr18WG1eRnUG7VXvgJwRMAC/TRN8yjimrspm2eWLjBdvX1ks9rG0t05NN7fA5Cjyp0vAzSr0n//FYtJDgIMYyYlO/ICFEtE8k/kNzdrB+mHOdjc2ynnNdrUZdq9Tt9uGg2V+Cl9dZ6hkQoPEVCkJ+6FnBrcvOp3f+U3xPUma8N9zxTnYnKDWeDqq1xJ7iICN4dMJnrNlwz+K5kMUAW4WDA6K3MNDT+6miJ4Mx8V7F42gy1vcgDyqRPGmGXMxh7kWfkti/cQZxu3t3WMI6Kkh4cEl7SSvWiuuaDwP4g7lrso7RwdZ7msAj1k5UCyIdFVPvANADAAt6CsblJADtDgtWK8esCP0ma9ternJe04y8H6JU52YjIlPzTMXcltO/jq2IY5nQxKn0324CZKyQF5lV5rF63MTU3+Ikb1mMEyBF7zcLCNdZTGhNf5086rrOBZKuDJmLhlx6AkPy5+Mg+YLD8JtNwP+DHadl/QFq5vZ99WEudeidvh3FvQ+TcQs/KwTBOtqQ47TN8UDxcuPWCL/zpPYpHN4NN6dCfoOst86Tz46WUYnIAoTjBm0K3EIn2l5h4H6/ZZGqrDNu593oebc5S6IROs7GvTYlthEE/hyRfnJSNmUDbdcCz04y23YvKHciZa7SyMY89nNsEMZWMtmmO6JH9GRJ4qblLjJhMKlT+fUBGeiEM4QpqwQZZn0b6tC/I2gC9J7sEoDoVFCEsDWz13rq01TTcFCaOgnj1Gf1yhTKI9YloQGplLA0pOAGdM5WaDvPDuD77O1YYY87q/yCZzk9myXgAVJ/+UuH07++X82uDBi1j9tY4SAuWIy1V1z3e0r26fBxi2/kvnNdy/+NW192orOdNUDjfXwqV9lOJaQruFbvvQrZlc8z00VrRc95Rvtf/y8luHnhkMY1hzN/u8m5adh15htjJ2qG9Lq7M/u4y4Vd8mdpJup2ijLlHlYledAxTgYfp5m+uJXKI1IyMWOdXx32kXNiP5LkB0DJ1ieu0nYrxxE4YlIy7pH6L+Dco30NgCpkibUEQkXfE9kb7hTXgDIeJevzNyniCYmOYOvqeShGIla6F3a5D2hXegJE1+tyqhAATmDzlO/wDAGyOUkdH2IImFzRbVcEMK/l0t8ZpM0SDOpctF1lc7an5fywCLRaztP7PXtrsA+8Sg0qZzShGslBWaVYmLz039QI26RUkQOteewjf7GnC/phMPxEmBbeI21ElDLJRJ1eRrXq+5NmoIqECAb8UHEYQF8K7dfosxmbO/j2z8+XNPXT1b2tkBsgAZtvm39STkNGIQxAMg+i/8pYktjf3n8NnY7OhxEsczvKezvaxw92AbZOO13SsngkxcedYAGbOsmSdNLV04rffiGFSy4InRjTUqou1qJ1Z+XaY3v+6divLKBrxot7k/wwcn7ewcdU2cpoGnPcylFLFYsuZ3DvHE45nk4YwJMHubiPwVkJbgEN63OHNm7EPG8A/6AAv7/rVjp/Tbvkfh6z9bf9isLdA/Y4VEO1rPd3CzVU90eQQ8Bnca1GQpHutlrFJ8FHAvBt0foVHPdRjnJAaSrvsY8NadznmkswEwNaka6sZa4hHaNqfM5n2/bX9QnPN93sghcMmiKp4eiiSr2vO2CgFGRs7CoEzPGa3iyM4HB3vKPtWDwwsrCgkpGoDU8q5iEXoeWvWV91g4zwdF6bBQ1ZYEzNXUW4JUa6e9OYaCCNH61th9+FD6h7mzaABgAOpzXC/Sq9JXPzbqU6wiTPEKSNUJtXwopUH6S+TuT5LNkuEa7wCnjmXoKfQ7FVqTyFwx87qKfjnEK42on/8nfy7QH1tIAeiCe1Ld6mpU85qrRzggmPkKqace5Ny4kH9ZBcvIMdVP94YO4XoNxxqDamLAfafWCqoGxIetRCohstkt98OSdljWsO9+zuAt3sXsoFUfmaX8D8zOsCrmMtBNcBNUGE1c1QCsWkR9angFPyzexKQdVSZ5r7Xf7zmF4YOPjIvWpX8PphuHlMeIf2AAAAAA==","クローゼット": "data:image/webp;base64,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","シャッター": "data:image/webp;base64,UklGRsIEAABXRUJQVlA4ILYEAABwHgCdASrAAMAAPmEqkUUkJKIW6pYASAYEtLbQ/97nv70/s/QZQLd/1HIXql/8cUkLmUvg/MnTl5in8r5gq/aFJtH1rAF82pG87MKgflgr9bF4J4BCUpr2fctHoOSQIdF/e6gMFA7fOsKqoM0XfPq1Y2hBzt8nhica8LXv1bB3wvJJNdSeXZQ1SkLXDHg+KjBFV6g+wbh886vTXa97bMSghzZxPykJ8w9Zm+zSGVXTP8sJzlS1vCz3KZLF8KK4Bfp6o9k8tsQEP/0Dq6LF641bGrBcy9Uh0DNT2WMTp0eLIQqDSgdK0nB33DFj9LTsopqN4Ec4Um0fWsAXzQAA/vvIv/e5aKQ/W0AAAPl+me6Cd4j6xU3wI+wM8c8YmVYNMpiuEFXN/w7+PLHFQ4tftU1gYRMnOWEVYg0CGGOP/PPjDKbApjnQV+zH+TlMmIddduYOFBKqLrmOGQut+mAMav8tuSjIFCAvT7NXmF4ftz0NkO4DY70DarL0FmO2NO42EdBZjlQz57odL/S+IXmof1+EP2q5NvzCRdJoRga8nFvD+WOBoKfMvSYMS0XMEJkqqq4Zlg/J/F5D+TnyjPoJJGZ8yqaMcBmvn/LzVMTX/40kbOL9IuQdfQ0yowX96PBuWLws6TYVrVj0baw8o7P880l3l1wLGAJ1pXCyt835kZlIyenJtku1b845iluHu5h5atfZvdBXLU76j+FgNBrxOaUHpUJROdRFMtI1iOVhWBYv6rAeZwhlXqwu5usPEjgK1Quraclj3r1rxpIxiuh2qt0s2Dp6xIwfhlOXEGgVxnoUvcmRgJztC7Ju3hk2RHJ+bG5k2UTsghoj2h3HArPeGMWsSz9taoa0OGsliNTqkjKHmhRVJ1fmMy1IphayHB9tc98aGN+BoeO51iczexeUzJvMyXbm224SHFKloSU4Jbf586q1xjrT7GdvqJJv2pNqvqlT9+bcbqZFc5RXqyi4BziYI1LX4ugwmMe3eS2nbEY/onYIrR5LePy2KHrCP0u5ASYhj6rrDtI9uWhEQt3KPFrIYxfGkqzcAMV6qH9+XXfB7WpA/L7AUdN3thN+3WxVHyjodeuZVAUwh+W0bBKPPdkoKXSXNc54H3rMDEOSg64TchzwxRQFg1Dhwg1Vb7OibryT7xWQtyAWVIFeKslvX55iDoR6XYr01+HWcnDb/M/HIU4aBKFBztpwcAHUG5t6SHpN1eH42FLGlRP4c6NFatfsT8tKo+B1LGx3fZExMOlvGpallWaoFx5uC0Z6xyqAVgUoo/7LRRE/KeANHfpZPHr7HRje1oKRudjmq7/7V0LME311Ae9vhWNjtDKPGN+8V7lrGj4sh2MSHNvtvPQq1mU5hZoSEF/39EGHE9+tHwOiRhXFKFADjEfgJb10a7ABuZ9zygqu+VZRSXFjNGe+D50X79AJFRjLZEwKYSRJVWkVRIuEftAhwkNSbmKdebsN1O6u9vlfT0O/U28fEZ3h39ktU+WG9hXJHLxcnfEKMV3mX1Np9H1Nn9CfUy00Baap+Z7KYJp+wmOMOU941Hj4ukJLEG+iNO2/fxQz099rWcle6WXcUZA8iptQ/p6/FDxvpKAAAAAAAAA=","開口（建具なし）": "data:image/webp;base64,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"};
  /* CAD-834：［開き方］の絵を写真調に（チャットくん作 CAD-opening-16・192px WebP）。キー＝「付ける物｜開き方」。無い物は今までの絵 */
  var OPPIC = {"引き戸|片引き戸":"data:image/webp;base64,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","引き戸|引違い戸":"data:image/webp;base64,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","引き戸|片引き戸（上吊り）":"data:image/webp;base64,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","玄関|シングル（片開き）":"data:image/webp;base64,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","玄関|親子ドア":"data:image/webp;base64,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","玄関|引き戸 片引き":"data:image/webp;base64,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","玄関|引き戸 2枚建":"data:image/webp;base64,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","クローゼット|折れ戸 2枚":"data:image/webp;base64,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","クローゼット|折れ戸 4枚":"data:image/webp;base64,UklGRlwLAABXRUJQVlA4WAoAAAAQAAAAvwAAvwAAQUxQSHMAAAABcGPbttJcvPZx8OeCz7+GJCXyXrT9EnsRMQFwgZ6v7d4z3feQqlppea1SeECIibV9Qvgw0EpavtLwgjfW8o3Ff+I/8Z/4T/wn/hP/if++D9BKWr7Si5GJtZx4fNZc5ouWz5fmAUiqstLyskpgip62v7L7AFZQOCDCCgAA0DsAnQEqwADAAD5FHIlDoqGhHBj2SCgERLSzY0ok8sNBFa9jyhPxVhfDFA7kfDP6T5OmjWJoo4P+X7VXZq4QHoc/7X26fDf6w4GQKCxkY2fNNKiU6NnCicmo0uAKxbIIE1DzexdAa3Jiy2Xl1rW3/uVYg1cepVdIHQ+mCVqjJ0hJMM+lrkG7Y/4SoLwS4WE1Gm2728jozpSRbXdYPiB59UpT18+16L5OIXGpvTDWcNQy4xvFwtaOV9VHgaanD8gvPgzEyV89KqxQtBwSqC5hu1AWTzkiAncYu+zwJnRO1mZzl2FBVPZqWV/WwdMqbtuj91O9VvrKdGLstr/p+czyO6/9UJaFX+qsu/tKAtdrGZj17sQBjLk+V0ZqhKeHzjN/mPok2Z7/QtQ0X/aUIggIpT5+nxV3CuVu09Cyj6Y+UfSZMLEtY08e6j2TRwb2LGpasjgGFLJ4A0Rx8HUK3E+oUrLjC5M9sosSOLTdLhxGDFv4VZCnKz7sS88zYlTSj2tn24oOu4BpNrW1Wds3wmJbpFhScUc0COeegGMjcJ9AsMu6Z9B0hVsXmT1ZCGTBrsjpj+OKTQIQe8VzTHvusdkdQ3qeHKinhHJG59Jn8qr3uix2P50qhmjh1+dyjwTAFUkLq7Nrnm8aAAD+/O1Rfxs7fyeNZVhAiaVdttbPBgNBJzWnMUQV+jBY2TGh1+hCzLZzZy0aVSpoNa46fKrx7mKZE+bMTFHqaEtMjfWssEzSOFuT3IFVZ3CM4DCu9KEhUp4XQBemcACpcDrkAMveakBR4OU4l0vXN1QUuFUtjvEGL7aeaS2dftmeg07g79hy4g+/ErjG2jf5qLMBIL8pSLCvoqJz0VZMWZKWbV98HtA7f4rOcuo/npEaikoZ6vEnT3ZWqK/AKDtroVzIPNVxTYNg+MS88dcso0tJdkww0+7SviK1Hu7m53I/KoDRheFq6HyyBhRYU/UWaz20+N/H3gPVlH9kZ6scMDKtm0vNcYlhBFI2xTWwIlMetxBhR2wufaaiLsdHQ1Y80B/1rHisZpiAsoOExdJTrAwiwc5ddvJVmMTsD/v4557+7iJs0/Z7yLXq0MU8Kr+HQtCZhiGMpuh26xPR+Nx/89frypf6eGe1z/I34kr+1Ykaps9dfYK9ZBk6uJbc8yRLWS4Tu/oKcpH2BWw4SQdrOjsCzEKutNKBbYTqw46QUz+37G6y2tcMIJSg8B9Zb/E+vyE9iF6dA3Z89QGitri9auRUdYWwQOCk60sdE2QYJNyzZ3n1yOeWGqs50+0b463LeD/d/MRQ9lunfqS/uAElDKrH/GVgIDxZN3xTjcQ28QIqi1Z+WXfsrhIm3LEPx5c4d3MY9QdrA3jcNDQ2EBWPonRr+xSJtR4dWEwRBOYwsO5jGxenUuvyOjAiWKRSNtQOgdf29nrOGhr5rAyui3lUTezVTnp95KCoFGv4mDCkXRzC1xmcKH3uy8yNaohQkKGf9x7Xmm8LtxplDyKkGzeGceLuvgQyCoUp6NJAyL+nt7q2Rzal8stdAVw8ng1EXzy2CAwIhyeGRoH9SdXGlapu7vWSczaqFgMcAXlTo2MCH4kG1N/zC7hwkWRj9G8Tzu1nKxrxNRuntyy1xca3ceWRbByllvHcktQta8FHxGQm2YZnkdh0GrfnwAX2ACP4zVb0FbF95VZTi/apT9n1ygvhAvIYtAJ2J+8V5RsBdhC/6eCEEkOBZf7LLrVVTF8AaK5PEnAndSWxmUBZUwWsL59IkmULpuiuas2qLQ+2x37sz0jpJlq46iaMIKQhO6NYOrFSULl82+JtffAVCHb/neS9rmHp78V0lDlpmiMdEsmJIOfneahDf5HMMWBVR1tSOQtwJH5926dBcdAsIYGrFcH7pxvk5bCtfkZPUZ4KrTwV20W0ipvHvc23bD8w+F8hLjtpUkErpDc97uEpyYjgM5c8rqN6ckLsSwcqzrZS2Jt0eLNRes1Ql6S8mMhTeZUfBVaBn0oBWgJ8KwrDGt8mn14kfKJPi0gmpqviG+STxDsZGcHgikTUfbdwdwvQ7Ezs8/keBQO4TovnsCEmq1EpZsbozku1gILtA52fgbVwsr9pPRj/kQll/298Uc4KPU3s2B0/iWZa1BIwiQWu+Nytshv1XfnciCI2ABsPqyiiWNLvK/emg0o9RQ7httKPP7FC8lutIfWwutRCOLXgpdFl3k+6vXj3E/86/oheRAPIfCdQTBVwXfv/+Sg/DJ5JqTHI9L+UL8fm2EAodwehBrzCGV5OGJyJpsCpuKoFgwu8crW5EL9K6fsAhGLPXe408xL6sWiiLjOAh77Gjgq/3iTeM0v9kz868rWlrSOIy/F2m9hNa2n1a9h2Gon2XOskaj7OEm/IMirLF6MFznBhLyvpVq6atKoD3iQxXHhPu23V4Gg2IsXyxGHCgjHALeOMFdH+wKwmuYf+rnbClRLLLovUeXZm56v+f/oAZdVgT85OqPD550pFVxbGbf/Lca+zEdA64j/NLazpFfrOPjBS5NmauxD9eoPtaRwQcZWZS2RvnC739DVOemFszcC8pNbCh1E57YtwcVp3QKMP55gMKoKu8y24De6YCua4LKK2WkzvFFsqK8m/Rxz/kUSblCN4AdDxqJmjtbvQ3ydw96m4eXKzxqb6MVjodaPx8Zf4AUBdf4ieFXJeKxsQzyJJn9IP6q3diaEt8b9E4ydjlgET4+cZy06Wq21j5mNnEhbpU1mrIJlVOnLl6DAi7FVyFLdpj7pfd70UlniyIV4jR7owyezduSbQe5OhgOUxM0/K2nhpV9N1wSdTJbMfzPFGaf73c5C0v/VH21zGTl1JjpHomcHhwJPNpzxvazW8pPunXFoXYExiDEq5ZXxxLSCtEpwyMlEEcgTW3/y8O6wpAFGgVecgLdbgAXWgGCN4LFYT81X+nf9sxl+Rq9Db8G2N6jWYheniLDzNKnykwKa+j9TDXupoNEQ57gyR7EzgSqZj0btVu8VyZdLbTcZucGh5hmEbuXqnWn/pRGJngymHF7LDIYAcKRxsglPrd+JvfMepsUMl9golyHPEGj/Oqsqt+dLhjK1n1JxK4a6wI7KlO6UiDNsp1+Xh0Auwbr0b502UVIp9vZcZco/bdyD+AtR+09RdrWjfPQ/ldANNQmYgT7gepcSF3wQY5yhgvw+xje00bkSLlsB6Ygr1ZGDsRjc1dLn9Q/D5hGYl5uUoKsdoDLOaXu6aP0LpB0CKFL+x8IW1xrMCXksRFyxNYXV8fykeCsStSvr70KYeiXJ2053B5YDVz/i+vt5LSt9c/DCtsk/dFpiLZedCniy/XDfM6h6GW2NBBxa5xxKagyNBWDKKRd2LsutstADcVxrXIl81iVX+JMTXfmaNTkUUIspOLmD8q3pcBt735ALnIu2nVSy5qkPVcAseLNFE/BRA/4diheIn3DSQuWiY7hUgi5trFJBRw2BNVjPWQ7bU85FQcopNL/dV/IQyH/VpjWrh+h/UT+WBpMXW6cWhsTiDzClShR/0Vs5beuoZw1tTODrVANdbER0PSKyB6gKQVVTjLmNiOQY8W1MjQq62GspRinG9Pdu4wz8r3aKjDpKq8P9e7EfGRjrwvbdJ52b9vTP90tR9HNAMJo8P7WCcItewGBLzaztFgIPvPI4V+2Borqb9r9ogpW4RUAAA","窓|腰窓":"data:image/webp;base64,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","窓|掃き出し":"data:image/webp;base64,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","窓|小窓":"data:image/webp;base64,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","窓|FIX":"data:image/webp;base64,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","シャッター|手動":"data:image/webp;base64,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","シャッター|電動":"data:image/webp;base64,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","シャッター|オーバースライダー":"data:image/webp;base64,UklGRsIFAABXRUJQVlA4WAoAAAAQAAAAvwAAvwAAQUxQSG0AAAABYBvJVpv3JWJCWlAT0Ihc/y3g5UNvfkRMANj/7P9nKJW7nZb2PkEZbXa5NgoECPR5t/cQszrauMttrJea7PMu97lh/7H/2H/sv12RfNrlPq3lkHd5yBv8PvNLBFntdgnCIaRit9MS+5/9//gEAFZQOCAuBQAAUCMAnQEqwADAAD5JHo1EIqGhmHhtPCgEhLS20PJeGP11Pyv6Bar+MeLDvXvSif5v6MswLt3e0vCr7oAV0uvCux9L7MT/NDaBPURp9VIyqfGYj7143anDIWw3FvAy/UmCH4piBpSy/qLF78BnEIqwodGm3ilCecao9gh2EFa/mEQqjHhpWfn6I0kvFLFnRM9nhnLw0r+llEPfEfh2zLp9cBCDsCiXCa6y3l0Sxkfy+OsuNquxfGNkRY+QS6CPx3gi575zeTMWSDiSoMqXe+6Fu0nF/1AxNqXBT3MyJI5S3A3uqMS8bz7x7b1PpsbM18eps5WX7W6KCNIZzkFtc35gEtAMrewjXRjDAKMhsQamcMltigmeu2+BOvPPNHY+l9mJ/mVAAP7+BtAAAAAAMn8E870hTxbdaMlKF5m5XcWAAFpizXm0oVqpfJSYih4x9qb+F3YscVHT/+AxyV4Iln19DVoeL0/q7bHbITaBLtDR2bl6U7r6zzh6D1lXUJ7B4n8qlIHH2mgNq12U7V+eKq8XBURtb8QXxPM8I6nmjHvyMEptyc4Ya2YaWdVhXMQcbZroxfTXMt5fbTUMKld0+evRAJUj8PoOwnVs6hoGUycKl2Xf/hTYhuwpL+AWqkDtSsCSHlMmnT3blk7b+Pe7Ua6iqf4tHTFoLZJ0Va65OfhFahvG3hr+k76kJCtkVT1oCFgvmqp7Y7b6tZoHjtiyafs4YI6NYTGmoB7bfso72HHgccQyrycpA+DK68YvizfqZgySmmbe6eGeARUmrrb0dEJ3yw+be81VZs2G/LW7MmOQbAvXd23hHfA1v3NjjjNIkBBUQxvqzstJ/n3Azcngd/rUV9dNbaK4OBtK0sbP7QX1Nsid0PjOpWQFrt5CDA9Cafl/4Uv186iB0IPPjsmpw9kkcPufLk3OFk2txV8TR43GYOAwr2SHRSgPKpX1YXUP+M6g2A+jr+qqVX5LODYLvYuW3NnkLmwl1BS86emRNDUpKr/iJzYECZocJABFTH5ANH6EKSwG+mLTd6+RL+4inNeTkZ05522i30nHt5uBaULt0o+R83GFXZEGxfDQLlMzQcQEiTZpPaiMQRlIzalqK4aZAl5XOVoIuRH4FbqTqYEMG1AJfFSkdGoW/DHoKqtREon1kdzQq7YeUnHhRRHIAJCp6Pce4AMpkAvDFAL/OdOru84EKn7PvebJsR/AWYf+87F1KgAwhGic+iyQQknnUqc20v9xyZ8x6OpP+uArnmJohluQuLTfV0YvpG15xMD9s7dJ/HHFB6FFQtc1+jVyJoSiXI14hemKKw61TlEmuwQHChuGIs/Sg6o7KSodcl9IuU1p/rhfWDvxGIew/8pfWLfpk8pF6/HPeboZ+B1w7jAq+9ckELa35G1sF5WmG+kRYRpZBIbEmN2T869iw3O4Br5SKxztbf1N5lu/3ncLJ4YOM6khWTGi7eT5upCkRkK4Zm5zx+JHHxGWzc3soeJRMs0PNn9OnjnUC3wcqoU/1ErYFSoaNZOqQLb+P24ROh881812gJ06qOOCHV2iV+T2vye0+cfjmbSVdT3eqkWh4u0+ED93og//HLdMFgqFiKD3zqKzci+uqjzYpZWKWsQwoifoLil7biM1lLUrdd09ztgJVRSnkINdbdZ3g8wLwnKV3qkxkSpuV/4r7xc1EcjOueH7tebUY3UO8GWoSs7EcKbEU3lrURbkU6zsnB0//6YuZzl1DZm7sF/67eEU6y9ceSCuGrVd5wpFWAAAAAAAAAAA"};
  function opPic(g, o, x){ var u = OPPIC[g.n + "|" + o[0]]; return u ? '<img src="' + u + '" alt="" style="width:76px;height:76px;object-fit:contain;pointer-events:none">' : (x ? wzIcon(x.cat, x.name) : ""); }
  function wzPic(g){ var u = WZPIC[g.n]; return u ? '<img src="' + u + '" alt="" style="width:64px;height:64px;object-fit:contain;pointer-events:none">' : wzIcon(g.icon[0], g.icon[1]); }
  function chooseSpec(ctx){
    if (!A || !usable()) return false;
    if (typeof SASH === "undefined"){ say("選ぶ画面の部品が見つかりません"); return false; }
    off(true);
    var mb = document.getElementById("mbox"), md = document.getElementById("modal"); if (!mb || !md) return false;
    var st = { g: null, o: null }, L = wzList(ctx);
    var T = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:92px;padding:8px;border-radius:12px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:15px;font-weight:800;color:var(--ink,#18202A)";
    var G2 = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px";
    var SK = "flex:1;min-height:46px;border-radius:10px;border:1px solid var(--ai,#2563B0);background:#F3F7FC;font:inherit;font-size:14px;font-weight:800;color:var(--ai,#2563B0)";
    var BK = "flex:0 0 auto;min-height:46px;padding:0 16px;border-radius:10px;border:1px solid var(--line,#DCE3EB);background:#fff;font:inherit;font-size:14px;font-weight:800;color:var(--ink,#18202A)";
    function done(x, w, h){
      md.hidden = true;
      var g = st.g, frame = "fixed";
      if (x.cat === "室内ドア" && /上吊り/.test(x.name)) frame = "outset";
      spec = { cat: x.cat, name: x.name, w: w || x.w, h: h || x.h, frame: frame, kind: g ? g.k : "door", label: (x.name && x.name !== x.cat ? x.cat + " " + x.name : x.cat) + " " + (w || x.w) };
      if (ctx && ctx.replace != null){ var so = S.sashes[ctx.replace]; spec = null; if (!so) return; try { pushUndo(); so.cat = x.cat; so.name = x.name; so.w = w || x.w; so.h = h || x.h; so.frame = frame; delete so.cat705; save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){} say("種類を変えました（戻すで戻せます）"); try { if (ctx.done) ctx.done(); } catch(e){} return; }   /* CAD-723：今ある建具の種類を替える */
      tool = "put"; refresh();
      if (ctx && ctx.p){ var r = null; try { r = window.KAKU2.placeAt(ctx.p[0], ctx.p[1]); } catch(e){} say((r && r.ok ? spec.label + "を付けました。" : spec.label + "は付けられません：" + (window.WHY724 ? WHY724(r && r.why) : "") + "。") + "同じ物は、ほかの壁をタップすると続けて付きます（終わる時は［やめる］）"); return; }   /* CAD-712：持ったまま＝続けて置ける */
      pick2put();
    }
    function foot(skip, back){
      return '<div style="display:flex;gap:8px;margin-top:12px">' + (back ? '<button type="button" id="k2wBack" style="' + BK + '">戻る</button>' : '<button type="button" id="k2wNo" style="' + BK + '">×</button>') + (skip ? '<button type="button" id="k2wSkip" style="' + SK + '">' + skip + '</button>' : "") + "</div>";
    }
    function bindFoot(onSkip, onBack){
      var a = document.getElementById("k2wSkip"), b = document.getElementById("k2wBack"), c = document.getElementById("k2wNo");
      if (a) a.onclick = onSkip; if (b) b.onclick = onBack; if (c) c.onclick = function(){ md.hidden = true; };
    }
    function step(){
      md.hidden = false;
      if (!st.g){   /* ① 何を付ける */
        mb.innerHTML = '<h3>何を付けますか</h3><div style="' + G2 + '">' + L.map(function(g, i){ return '<button type="button" data-wz="' + i + '" style="' + T + '">' + wzPic(g) + "<span>" + g.n + "</span></button>"; }).join("") + "</div>" + foot("スキップ（" + L[0].n + "で置く）", false);
        mb.querySelectorAll("[data-wz]").forEach(function(b){ b.onclick = function(){ st.g = L[+b.dataset.wz]; st.o = st.g.open.length === 1 ? st.g.open[0][0] : null; step(); }; });
        bindFoot(function(){ st.g = L[0]; var r = wzRows(st.g, st.g.open[0][0])[0]; if (r) done(r[0]); }, null);
        return;
      }
      var g = st.g;
      if (!st.o){   /* ② 開き方 */
        mb.innerHTML = "<h3>" + g.n + "：開き方</h3>" + '<div style="' + G2 + '">' + g.open.map(function(o, i){ var r = wzRows(g, o[0])[0], x = r && r[0]; return '<button type="button" data-wo="' + i + '" style="' + T + '">' + opPic(g, o, x) + "<span>" + o[1] + "</span></button>"; }).join("") + "</div>" + foot("スキップ（" + g.open[0][1] + "で置く）", true);
        mb.querySelectorAll("[data-wo]").forEach(function(b){ b.onclick = function(){ st.o = g.open[+b.dataset.wo][0]; step(); }; });
        bindFoot(function(){ var r = wzRows(g, g.open[0][0])[0]; if (r) done(r[0]); }, function(){ st.g = null; step(); });
        return;
      }
      /* CAD-712：大きさは聞かない（標準の大きさですぐ置く。大きさは置いたあと窓をタップ→［大きさ］。ルール7） */
      if (!st.big){ var R0 = wzRows(g, st.o); if (R0[0]){ done(R0[0][0]); return; } }
      var R = wzRows(g, st.o), on = (g.open.filter(function(o){ return o[0] === st.o; })[0] || [st.o, st.o])[1];
      mb.innerHTML = "<h3>" + g.n + (g.open.length > 1 ? "（" + on + "）" : "") + "：大きさ</h3>"
        + '<p style="margin:2px 2px 0;font-size:12px;color:var(--sub,#5B6673)">幅×高さ（枠の外の寸法・mm）</p>'
        + '<div style="' + G2 + '">' + R.map(function(q, i){ var x = q[0]; return '<button type="button" data-ws="' + i + '" style="' + T.replace("min-height:92px", "min-height:64px") + '"><span style="font-size:17px">' + x.w.toLocaleString("ja-JP") + " × " + x.h.toLocaleString("ja-JP") + "</span>" + (i === 0 ? '<span style="font-size:11px;color:var(--sub,#5B6673)">よく使う大きさ</span>' : (/\d{5}/.test(x.name) ? '<span style="font-size:11px;color:var(--sub,#5B6673)">' + x.name + "</span>" : "")) + "</button>"; }).join("")
        + '<button type="button" id="k2wPad" style="' + T.replace("min-height:92px", "min-height:64px") + '"><span>寸法を入れる</span><span style="font-size:11px;color:var(--sub,#5B6673)">幅と高さを数字で</span></button></div>'
        + foot(R.length ? "スキップ（" + R[0][0].w + "×" + R[0][0].h + "で置く）" : "", true);
      mb.querySelectorAll("[data-ws]").forEach(function(b){ b.onclick = function(){ done(R[+b.dataset.ws][0]); }; });
      bindFoot(function(){ if (R[0]) done(R[0][0]); }, function(){ if (g.open.length > 1) st.o = null; else st.g = null; step(); });
      var pd = document.getElementById("k2wPad");
      if (pd) pd.onclick = function(){
        var base = R[0] ? R[0][0] : { cat: "室内ドア", name: "片開き", w: 780, h: 2033 }; md.hidden = true;
        if (typeof openPad !== "function"){ done(base); return; }
        openPad({ title: "幅（枠外・W）", unit: "mm", value: base.w, done: function(w){ if (!w){ step(); return; }
          openPad({ title: "高さ（枠外・H）", unit: "mm", value: base.h, done: function(hh){ if (!hh){ step(); return; } done(base, Math.round(w), Math.round(hh)); } }); } });
      };
    }
    step();
    return true;
  }
  function pick2put(){
    if (dotPlace()) return;
    if (spec.put === "kan"){ say("間接照明：付けたい壁の近く（部屋の中）をタップしてください。形を選ぶと、その壁の端から端まで付きます"); return; }   /* CAD-1141 */   /* CAD-780：緑の点がある時は、まずそこに置く（そのあとは続けて置ける） */
    var where = (!spec.put || spec.put === "fx") ? (fxType(spec.k) === "wall" ? "貼りたい壁の面をタップ" : "置きたい壁をタップ") : "置きたい所をタップ";
    say(spec.label + "：" + where + "してください（続けて置けます。置いた物はつかんで動かせます" + (!spec.put ? "・ドアはタップで向きが変わります" : "") + "）");
  }
  function wallsNow(){ var r = rd(); return (r && r.ok && Array.isArray(r.walls)) ? r.walls.filter(function(w){ return w.state !== "remove" && w.len > 0; }) : []; }
  function nearWall(p, W, maxPx){
    var best = null, lim = (maxPx || 25) * pxmm();
    W.forEach(function(w){ var d = segD(p[0], p[1], w.a, w.b); if (d <= lim && (!best || d < best.d)){ var L = w.len, t = L > 0 ? Math.max(0, Math.min(1, ((p[0] - w.a[0]) * (w.b[0] - w.a[0]) + (p[1] - w.a[1]) * (w.b[1] - w.a[1])) / (L * L))) : 0; best = { w: w, d: d, t: t, L: L }; } });
    return best;
  }
  /* つかめるのは、今置いている種類と同じ物だけ（窓の下にコンセントを置く、などが邪魔されない） */
  function grabAt(p){ var only = !spec || !spec.put ? "o" : spec.put === "lt" ? "lt" : spec.put === "fx" ? "fx" : "k"; return thingAt(p, only); }
  function putDown(e, n){
    if (n > 0 || !spec) return;
    var p = toPlan(e); if (!p) return;
    var pk = grabAt(p);
    if (pk){
      var ro = pk.t === "o" ? S.sashes[pk.i] : recOf(pk.t, pk.i), nid = ro && ro.nid;
      if (fresh(nid)){   /* 置いた直後・直した直後：すぐつかむ */
        e.preventDefault(); e.stopPropagation(); try { A.mid.setPointerCapture(e.pointerId); } catch(x){}
        drag = { id: e.pointerId, t0: pk.t, i: pk.i, nid: nid, x: e.clientX, y: e.clientY, t: Date.now(), moved: false, W: wallsNow(), to: null, p0: p };
        return;
      }
      /* それより前の物：長押しでつかむ。指が先に動いたら、図面を動かす方（ここでは止めない） */
      endHold();
      hold = { id: e.pointerId, pk: pk, nid: nid, x: e.clientX, y: e.clientY, t: Date.now(), p: p };
      holdTm = setTimeout(function(){
        if (!hold) return; var h = hold; hold = null;
        drag = { id: h.id, t0: h.pk.t, i: h.pk.i, nid: h.nid, x: h.x, y: h.y, t: h.t, moved: false, W: wallsNow(), to: null, p0: h.p, fromHold: true };
        try { if (navigator.vibrate) navigator.vibrate(15); } catch(x){}
        say("つかみました。指を動かすと動きます");
      }, 450);
      return;
    }
    tapP = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), sel: selNow() };   /* 図面は動かせるまま（タップだけ拾う） */
  }
  function endHold(){ clearTimeout(holdTm); hold = null; }
  function putMove(e){
    if (tapP && e.pointerId === tapP.id && Math.hypot(e.clientX - tapP.x, e.clientY - tapP.y) > 8) tapP = null;
    if (hold && e.pointerId === hold.id && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) endHold();   /* 長押しの前に動いた＝図面を動かす */
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault(); e.stopPropagation();
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 8) return;
    drag.moved = true;
    var p = toPlan(e); if (!p) return;
    if (drag.t0 !== "o"){ dragOther(p); var o5 = recOf(drag.t0, drag.i), ex5 = (drag.t0 === "k" && typeof tkExt === "function" && o5) ? tkExt(o5) : [0, 0]; loupe55(e, drag.t0 === "fx" || drag.t0 === "lt" || (drag.t0 === "k" && Math.max(ex5[0], ex5[1]) <= 300)); return; }   /* CAD-1055：小さい物は虫眼鏡 */
    var sa = S.sashes[drag.i]; if (!sa) return;
    var nw = nearWall(p, drag.W, 60);
    if (!nw){ clearOv(); drag.to = null; say("壁の近くまで持っていってください"); return; }   /* CAD-1055：動かしている間に理由 */
    if (nw.L < sa.w){ clearOv(); drag.to = null; say("この壁は短くて入りません（幅 " + fmt55(sa.w) + "mm）"); return; }
    var pos = Math.max(0, Math.min(nw.L - sa.w, nw.t * nw.L - sa.w / 2)), u = [(nw.w.b[0] - nw.w.a[0]) / nw.L, (nw.w.b[1] - nw.w.a[1]) / nw.L];
    drag.to = { wall: nw.w.id, pos: pos, host: { t: nw.w.t, i: nw.w.i } };
    clearOv();
    S2("line", { x1: nw.w.a[0] + u[0] * pos, y1: nw.w.a[1] + u[1] * pos, x2: nw.w.a[0] + u[0] * (pos + sa.w), y2: nw.w.a[1] + u[1] * (pos + sa.w), stroke: "#2563B0", "stroke-width": 6, "stroke-opacity": ".55", "stroke-linecap": "butt", "vector-effect": "non-scaling-stroke" });
    var sd5 = ((p[0] - nw.w.a[0]) * -u[1] + (p[1] - nw.w.a[1]) * u[0]) >= 0 ? 1 : -1; wallDims55(nw.w, pos, pos + sa.w, sd5, "");   /* CAD-1055：部屋の中の壁の面から */
  }
  function putUp(e){
    if (hold && e.pointerId === hold.id){   /* 長押しになる前に離した＝タップ。ドアは向きを変える（置く道具でドア窓を持っている時だけ）。他の物の上には置かない */
      var hh = hold; endHold();
      if (e.type === "pointerup" && hh.pk.t === "o" && !spec.put && Date.now() - hh.t < 450){ flipAt(hh.pk.i); setTimeout(function(){ try { var z = zumen(); if (z) z.select(selNow()); } catch(x){} }, 0); }
      return;
    }
    if (drag && e.pointerId === drag.id){
      if (!drag.fromHold) e.stopPropagation();   /* 長押しでつかんだ時は、図面にも指が離れたことを知らせる（図面の指の数がずれないように） */
      var d = drag; drag = null; clearOv();
      if (e.type !== "pointerup") return;
      if (!d.moved){ if (d.t0 === "o" && !d.fromHold && !d.g48 && Date.now() - d.t < 600) flipAt(d.i); return; }
      var res = d.t0 !== "o" ? (d.to ? moveOther(d) : null) : (d.to ? moveTo(d.i, d.to) : null);
      if (res && res.ok) touch(d.nid);
      return;
    }
    if (tapP && e.pointerId === tapP.id){
      var t = tapP; tapP = null;
      if (e.type !== "pointerup" || Date.now() - t.t > 500) return;
      var p = toPlan(e); if (!p) return;
      var r = !spec.put ? place(p) : spec.put === "lt" ? placeLt(p) : spec.put === "fx" ? placeFx(p) : spec.put === "kan" ? kanAt1140(p) : placeTk(p);
      if (!r.ok && r.why !== "clash" && r.why !== "msg" && window.WHY724) say((spec.label || "") + "は置けません：" + WHY724(r.why));   /* CAD-725：置けない時は必ず理由 */
      if (r.ok || r.why !== "far") setTimeout(function(){ try { var z = zumen(); if (z) z.select(t.sel); } catch(x){} }, 0);
    }
  }
  /* 置く：今の addStdOpening と同じ記録（距離の物差しだけ新しい図面） */
  function place(p){
    if (!appOk() || !spec) return { ok: false, why: "no-app" };
    var nw = nearWall(p, wallsNow(), 25); if (!nw) return { ok: false, why: "far" };
    var h = { t: nw.w.t, i: nw.w.i }, x = spec, L = nw.L;
    try { if (typeof hgRemHost === "function" && hgRemHost(h)){ say("撤去する壁には置けません"); return { ok: false, why: "remove" }; } } catch(e){}
    if (L < x.w){ say("この壁には建具を付ける空きがありません"); return { ok: false, why: "short" }; }
    var snap = function(v){ return (HB.__snap207 ? HB.__snap207.sash(x.cat, v) : Math.round(v / 5) * 5); };
    var p0 = Math.max(0, Math.min(L - x.w, snap(nw.t * L - x.w / 2)));
    var same = (S.sashes || []).filter(function(o){ return o.drawn && o.host && o.host.t === h.t && o.host.i === h.i; });
    var free = function(v){ return v >= 0 && v <= L - x.w && same.every(function(o){ return v + x.w <= o.pos || v >= o.pos + o.w; }); };
    var pos = p0;
    if (!free(p0)){
      var cs = []; same.forEach(function(o){ cs.push(o.pos + o.w + 50, o.pos - x.w - 50); });
      cs = cs.map(function(v){ return Math.round(v / 5) * 5; }).filter(free).sort(function(a, b){ return Math.abs(a - p0) - Math.abs(b - p0); });
      if (!cs.length){ say("この壁には建具を付ける空きがありません"); return { ok: false, why: "full" }; }
      pos = cs[0];
    }
    var rec, i;
    try {
      pushUndo();
      rec = { cat: x.cat, name: x.name, w: x.w, h: x.h, wall: h.t === "e" ? h.i : -1, n: 1, price: 0, drawn: true, host: h, pos: pos, flip: (h.t === "e" && /玄関|勝手口/.test(x.cat) && !/引/.test(x.name || "")) ? 1 : 0 };
      if (x.frame && x.frame !== "fixed") rec.frame = x.frame;
      S.sashes.push(rec); i = S.sashes.length - 1; try { rec._o752 = 1; rec._f752 = +rec.flip || 0; } catch(e){}   /* CAD-752：ドアはおすすめの向きで置く（少し後で向きを決める） */
      try { sel = { t: "o", i: i }; flashAt = Date.now(); } catch(x2){}
      save(); if (typeof drawPlan === "function") drawPlan();
      touch(rec.nid);
      var cl724 = rec.nid ? clashOf(rec.nid) : null;
      if (cl724){ S.sashes.splice(i, 1); try { undoStack.pop(); } catch(x3){} save(); if (typeof drawPlan === "function") drawPlan(); say("そこには " + (cl724.kind === "switch" ? "スイッチ" : cl724.kind === "outlet" ? "コンセント" : "壁の物") + " があるので建具を付けられません（先に動かすか消してください）"); return { ok: false, why: "clash" }; }   /* CAD-724 */
      if (typeof ipOK === "function" && typeof sashAskState === "function" && ipOK(rec)) sashAskState(i);
    } catch(e){ warn("置く", e); say("置けませんでした。戻すで元に戻せます"); return { ok: false, why: "error" }; }
    return { ok: true, i: i, pos: pos, host: h };
  }
  function moveTo(i, to){
    var sa = S.sashes[i], m = mado(); if (!sa || !m || !sa.nid) return { ok: false };
    var cmd = { op: "set", id: sa.nid, pos: to.pos }; if (!(sa.host && sa.host.t === to.host.t && sa.host.i === to.host.i)) cmd.wall = to.wall;
    var r = m.write([cmd]);
    if (!r || !r.ok){ var why = r && r.why; say(why === "dup" ? "同じ所に同じ物があります" : why === "too-short" ? "その壁には入りません" : "そこへは動かせません"); return { ok: false, why: why }; }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    return { ok: true };
  }
  /* 照明・電気・設備を置く／動かす */
  /* CAD-724：あり得ない置き方を止める（ドア・窓の開口の中にコンセント・スイッチ・紙巻器・手すりなど／その逆） */
  function fxBox(t){ var L = +t.len || 0, H = +t.hgt || 0, u = +t.u || 0, z = +t.z || 0;
    if (String(t.kind || t.k || (t.raw && t.raw.k) || "") === "aircon") return [u - 400, u + 400, z - 145 - 30, z + 145];   /* CAD-762：エアコン本体（幅800・高さ290）。下は窓・ドアの枠（30）の分あける */
    if (L > 0) return [u - L / 2, u + L, z - 20, z + (H || 60)]; return [u - 45, u + 45, z - 45, z + 45 + H]; }
  function saBox(t){ return [+t.u || 0, (+t.u || 0) + (+t.w || 0), +t.sill || 0, (+t.sill || 0) + (+t.h || 0)]; }
  function hits(a, b){ return a[0] < b[1] - 10 && b[0] < a[1] - 10 && a[2] < b[3] - 10 && b[2] < a[3] - 10; }
  /* CAD-734：片引き戸は、開口の半分と、扉が引き込まれる半分（戸袋・扉の走る所）に分けて見る。
     開口＝両面とも付けられない／両側薄壁の戸袋＝壁の中に扉が入るので両面とも付けられない／
     片側壁の戸袋・アウトセット＝扉が走る面だけ付けられない（反対側の面は付けられる） */
  function kataOf(sa){ var raw = (sa.raw && typeof sa.raw === "object") ? sa.raw : sa; if (String(sa.kind || raw.cat || "") !== "室内ドア") return null;
    var nmS = String(sa.name || raw.name || ""); if (!(nmS === "片引き戸" || /上吊り/.test(nmS))) return null;
    var fl = (sa.flip != null ? sa.flip : raw.flip) || 0, u = +sa.u || 0, w = +sa.w || 0, half = w / 2;
    return { open: (fl & 2) ? [u + half, u + w] : [u, u + half], run: (fl & 2) ? [u, u + half] : [u + half, u + w], side: (fl & 1) ? -1 : 1, both: raw.tob581 === "both" && raw.frame !== "outset", out: raw.frame === "outset" };
  }
  function blockWhy(fx, sa){
    var fb = fxBox(fx), sb = saBox(sa); if (!hits(fb, sb)) return "";
    if (String(fx.kind || fx.k || (fx.raw && fx.raw.k) || "") === "aircon") return "aircon";
    var k = kataOf(sa); if (!k) return "clash";
    if (hits(fb, [k.open[0], k.open[1], sb[2], sb[3]])) return "clash";
    if (k.both) return "pocket";
    if (fx.side == null) return "run";
    return fx.side === k.side ? "run" : "";
  }
  function clashOf(id){
    var m = mado(), r = m ? m.read() : null; if (!r || !r.things) return null;
    var me = r.things.filter(function(t){ return t.id === id; })[0]; if (!me || !me.wall) return null;
    if (me.list !== "sashes" && me.list !== "fx") return null;
    if (me.list === "fx" && /^(accent|board|tile|eco|shikkui|waist|demo|under)$/.test(String(me.kind || (me.raw && me.raw.k) || ""))) return null;   /* CAD-744：仕上げ材（板張り・タイル・腰壁など）は窓・ドアのまわりを切り欠いて貼るので、重なっても置ける（立体は窓をよけて張る） */
    var hit = null;
    r.things.some(function(t){
      if (t === me || t.wall !== me.wall) return false;
      var why = me.list === "fx" && t.list === "sashes" ? blockWhy(me, t) : me.list === "sashes" && t.list === "fx" ? blockWhy(t, me) : "";
      if (why){ hit = Object.assign({}, t, { why734: why }); return true; } return false;
    });
    return hit;
  }
  /* 置けない理由の文（CAD-734） */
  function clashMsg(cl){
    var w = cl && cl.why734;
    if (w === "pocket") return "ここは引き戸の扉が壁の中に入る所（戸袋）なので、スイッチ・コンセントは付けられません。扉が入る分だけ下地が両面に分かれて薄くなり、箱が入らないためです。戸袋の外の壁に付けてください";
    if (w === "run") return "ここは引き戸の扉が走る面なので付けられません（開けると扉がぶつかります）。反対側の薄い壁の面なら付けられます";
    if (w === "aircon") return "エアコン本体（高さ290）が、ドア・窓（" + ((cl && cl.kind) || "") + "）の枠にかかります。枠の上から天井までのすき間が足りないので、横の壁に付けてください";
    return "ドア・窓（" + ((cl && cl.kind) || "") + "）がある所には付けられません。横の壁をタップしてください";
  }
  try { window.FXCLASH734 = { why: blockWhy, msg: clashMsg, box: fxBox }; } catch(e){}   /* CAD-1071：扉を変えた後の見張り（fxfix1071）も同じ決まりで見る */
  /* 壁のその点に、スイッチ・コンセントが付けられない理由（無ければ ""）。立体で壁を触った時に先に見せる */
  function fxWhyAt(p){
    try {
      var nw = nearWall(p, wallsNow(), 25); if (!nw) return "";
      var r = mado().read(), u = nw.t * nw.L, fx = { u: u, z: 1200, side: nw.w.t === "p" ? sideOf(nw.w, p) : null };
      var hit = null; (r.things || []).some(function(t){ if (t.list !== "sashes" || t.wall !== nw.w.id) return false; var why = blockWhy(fx, t); if (why === "pocket" || why === "run"){ hit = Object.assign({}, t, { why734: why }); return true; } return false; });
      return hit ? clashMsg(hit) : "";
    } catch(e){ return ""; }
  }
  function wr(cmds, okMsg){
    var m = mado(); if (!m) return { ok: false, why: "no-mado" };
    var r = m.write(cmds);
    if (!r || !r.ok){ var why = r && r.why; say(why === "dup" ? "同じ所に同じ物があります" : why === "outside" ? "家の外には置けません" : why === "wall-open" || why === "wall-removed" ? "その壁には付けられません" : "そこには置けません"); return { ok: false, why: why }; }
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    try { (r.ids || []).forEach(touch); } catch(e){}
    if (okMsg) say(okMsg);
    return { ok: true, r: r };
  }
  function kanAt1140(p){ try { return window.KAN1140 ? KAN1140.placeAt(p) : { ok: false, why: "msg" }; } catch(e){ warn("間接照明", e); return { ok: false, why: "msg" }; } }   /* CAD-1141：間接照明は、形を選ぶ帯を出す（記録は S.kan1140） */
  function placeLt(p){
    if (!appOk()) return { ok: false };
    return wr([{ op: "add", list: "lights", k: spec.k, x: p[0], y: p[1] }]);
  }
  /* 点の物の高さ（室内図で置いた時に近い高さ。火災警報器・室内物干しは窓口が天井から決める） */
  var FXZ = { aircon: 2175, outlet: 300, usb: 300, tv: 300, lan: 300, switch: 1200, dimmer: 1200, sconce: 1800, spot: 2200, pendant: 2200, sensor: 2200, tvwall: 1000, coat: 1600, doorphone: 1400, panel: 1800, paper: 700 };
  function fxType(k){ try { return (typeof FK !== "undefined" && FK[k]) ? FK[k][1] : ""; } catch(e){ return ""; } }
  function sideOf(w, p){ var d = (p[0] - w.a[0]) * (-w.uy) + (p[1] - w.a[1]) * w.ux; return d >= 0 ? 1 : -1; }
  function isRf(){ try { return S.mode === "rf"; } catch(e){ return false; } }
  /* CAD-762：エアコンの高さ（本体の真ん中）。上は天井（壁の上）から80下げる。下に窓・ドアがあれば、枠（30）の上に本体が入るか見る（入らなければ今の高さのまま＝置く時に理由を出して止める） */
  function acZ762(w, u){
    var top = +w.z1; if (!(top > 1800 && top < 4000)) top = 2400;
    var z = top - 80 - 145, r = null; try { r = mado().read(); } catch(e){}
    (r && r.things || []).forEach(function(t){ if (t.list !== "sashes" || t.wall !== w.id) return; var b = saBox(t); if (b[0] < u + 400 - 10 && u - 400 < b[1] - 10){ var need = b[3] + 30 + 145; if (need > z && need + 145 <= top - 20) z = need; } });
    return Math.round(z);
  }
  /* CAD-829：壁の触った側の部屋（壁の芯から160mm、触った側へ出た点の部屋） */
  function roomOfFace829(nw, p){
    try { var w = nw.w, L = w.len || 1, ux = (w.b[0] - w.a[0]) / L, uy = (w.b[1] - w.a[1]) / L, fx = w.a[0] + ux * nw.t * L, fy = w.a[1] + uy * nw.t * L, nx = -uy, ny = ux, sg = ((p[0] - fx) * nx + (p[1] - fy) * ny) >= 0 ? 1 : -1;
      var q = (typeof roomAt === "function") ? roomAt(fx + nx * sg * 160, fy + ny * sg * 160) : null; return q && q.cid != null ? q.cid : null; } catch(e){ return null; }
  }
  /* CAD-829：アクセントクロスを、触った点の面に貼る／貼り直す／外す。pat＝柄（null で外す）。返り：{ok, how:"new"|"redo"|"off"|"none", why} */
  function acc829(p, pat){
    if (!appOk()) return { ok: false, why: "app" };
    var nw = nearWall(p, wallsNow(), 60); if (!nw) return { ok: false, why: "far" };
    if (nw.w.form === "open") return { ok: false, why: "open" };
    var c = { op: "add", list: "fx", k: "accent", wall: nw.w.id, pat: pat || "gray" }; if (nw.w.t === "p") c.side = sideOf(nw.w, p);
    var rm = roomOfFace829(nw, p); if (rm != null) c.room = "r" + rm;
    var m = mado(); if (!m) return { ok: false, why: "no-mado" };
    if (pat){ var r = m.write([c]); if (r && r.ok){ try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} var L829 = S.fx || [], nf = (L829.length && L829[L829.length - 1].k === "accent") ? L829.length - 1 : -1; return { ok: true, how: "new", fi: nf }; } if (!(r && r.why === "dup" && r.fi >= 0)) return { ok: false, why: r && r.why }; c.fi = r.fi; }
    else { var d = m.write([c], { dry: true }); if (d && d.ok) return { ok: true, how: "none" }; if (!(d && d.why === "dup" && d.fi >= 0)) return { ok: false, why: d && d.why }; c.fi = d.fi; }
    var f = (S.fx || [])[c.fi]; if (!f) return { ok: false, why: "gone" };
    try { pushUndo(); } catch(e){}
    if (pat){ f.pat = pat; if (rm != null) f.rm = rm; } else S.fx.splice(c.fi, 1);   /* 貼り直す時は、触った部屋の面だけにする（前に壁ぜんぶに貼っていた物も） */
    try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    return { ok: true, how: pat ? "redo" : "off", fi: pat ? c.fi : -1 };
  }
  function placeFx(p){
    if (!appOk()) return { ok: false };
    var nw = nearWall(p, wallsNow(), 25); if (!nw) return { ok: false, why: "far" };
    if (nw.w.form === "open"){ say("壁の無い辺には付けられません"); return { ok: false, why: "open" }; }
    var typ = fxType(spec.k), c = { op: "add", list: "fx", k: spec.k, wall: nw.w.id };
    if (nw.w.t === "p") c.side = sideOf(nw.w, p);
    var rf47 = roomOfFace829(nw, p);   /* CAD-1148：ユニットバスの中の壁は、手すり・タオル掛けだけ（メーカーのパネルなので、コンセント・スイッチ・クロスなどは付かない） */
    if (rf47 != null && window.isUbRoom1147 && isUbRoom1147("r" + rf47) && !/^(rail|towel)$/.test(spec.k)){ var m47 = "ユニットバスの中の壁はメーカーのパネルなので、" + (spec.label || "これ") + "は付けられません。手すり・タオル掛けだけ付けられます（コンセント・スイッチは脱衣所の側の壁に）"; say("⚠ " + m47); return { ok: false, why: "msg", msg: m47 }; }
    if (typ === "wall"){ var rm829 = rf47; if (rm829 != null) c.room = "r" + rm829; }   /* CAD-829：アクセントは、触った側の部屋の面だけ（壁が部屋をまたいでも、隣の部屋まで貼らない） */
    if (typ === "pt"){ c.u = Math.round(nw.t * nw.L); if (FXZ[spec.k] != null) c.z = FXZ[spec.k]; }
    if (spec.k === "aircon") c.z = acZ762(nw.w, c.u);   /* CAD-762：天井から80下げた所に本体の上。窓・ドアの上なら枠にかからない高さ */
    else if (typ !== "wall") c.at = { u: Math.round(nw.t * nw.L) };   /* 線・面の物：今の決まりの長さで、タップした所が真ん中 */
    if (spec.k === "demo" && !isRf()){ say("壁の一部を剥がすのは、リフォームの時だけです"); return { ok: false, why: "rf-only" }; }
    var r724 = wr([c]);
    if (r724.ok && spec.k !== "demo"){ var nid724 = (r724.r && r724.r.ids || [])[0], cl = nid724 ? clashOf(nid724) : null;   /* CAD-724：ドア・窓の開口の中には付けない */
      if (cl){ try { mado().write([{ op: "remove", id: nid724 }]); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} say(clashMsg(cl)); return { ok: false, why: "clash", msg: clashMsg(cl) }; } }
    return r724;
  }
  function placeTk(p){
    if (!appOk() || typeof addTenken !== "function") return { ok: false };
    if (window.KOHO && KOHO.under && KOHO.under("tk:" + spec.k) && KOHO.upper()){ say(KOHO.underWhy()); return { ok: false, why: "msg", msg: KOHO.underWhy() }; }   /* CAD-847：2階に床下の物は付かない */
    if (!in64(p[0], p[1])){ var m64 = "家の外には置けません（" + ((typeof TKN !== "undefined" && TKN[spec.k]) || "これ") + "は部屋の中の物です）"; say("⚠ " + m64); return { ok: false, why: "msg", msg: m64 }; }   /* CAD-1064：外壁の外側に棚・設備は付かない */
    var n0 = (S.tenken || []).length;
    try { HB.__putAt = [p[0], p[1]]; addTenken(spec.k); } catch(e){ warn("addTenken", e); } finally { try { HB.__putAt = null; } catch(x){} }
    var ok = (S.tenken || []).length > n0;
    if (ok){ var o833 = S.tenken[S.tenken.length - 1], h833 = null; var f833 = null; try { if (o833 && (o833.k === "makura" || o833.k === "chudan")) o833.w = 99999;   /* CAD-1044：枕棚・中段棚は置いたら壁いっぱい（ドア・開口はよける） */ if (typeof tkFit830 === "function") f833 = tkFit830(o833, true); h833 = (typeof tkOpenHit830 === "function") ? tkOpenHit830(o833) : null; } catch(e){}   /* CAD-833：壁と壁の間に収め、ドアの前なら置かない */
      if (h833){ try { var nm833 = (typeof TKN !== "undefined" && TKN[o833.k]) || o833.k; var m833 = window.MADO; if (m833 && o833.nid) m833.write([{ op: "remove", id: o833.nid }]); else S.tenken.pop(); save(); if (typeof drawPlan === "function") drawPlan(); say(nm833 + "は" + h833.name + "の前には置けません。ふさがない所をタップしてください"); } catch(e){} return { ok: false, why: "msg" }; } }
    if (ok && f833 && f833.door){ try { save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){} setTimeout(function(){ say(((typeof TKN !== "undefined" && TKN[o833.k]) || "") + "は、ドア・開口をよけて幅 " + o833.w.toLocaleString("ja-JP") + "mm で置きました（大きさはあとで直せます）"); }, 400); }
    if (ok) touch(S.tenken[S.tenken.length - 1].nid);
    return ok ? { ok: true, i: S.tenken.length - 1 } : { ok: false, why: "none" };
  }
  function recOf(t0, i){ return t0 === "lt" ? (S.lights || [])[i] : t0 === "k" ? (S.tenken || [])[i] : t0 === "fx" ? (S.fx || [])[i] : null; }
  function dragOther(p){
    var o = recOf(drag.t0, drag.i); if (!o) return;
    clearOv();
    if (drag.t0 === "fx"){
      var nw = nearWall(p, drag.W, 60); if (!nw || nw.w.form === "open"){ drag.to = null; say("壁の近くまで持っていってください"); return; }
      var typ = fxType(o.k), side = nw.w.t === "p" ? sideOf(nw.w, p) : (nw.w.inner || 1), nx = -nw.w.uy * side, ny = nw.w.ux * side, off = (nw.w.th || 120) / 2 + 95;
      if (typ === "wall"){ drag.to = null; return; }   /* 壁1面の物（アクセントクロス）は動かさない（消して置き直す） */
      if (typ === "pt"){
        var u = Math.round(nw.t * nw.L);
        drag.to = { wall: nw.w.id, u: u, side: nw.w.t === "p" ? side : null };
        S2("circle", { cx: nw.w.a[0] + nw.w.ux * u + nx * off, cy: nw.w.a[1] + nw.w.uy * u + ny * off, r: 90, fill: "rgba(37,99,176,.18)", stroke: "#2563B0", "stroke-width": 1.5, "vector-effect": "non-scaling-stroke" });
        wallDims55(nw.w, u, u, side, "");   /* CAD-1055 */
        return;
      }
      var len = Math.min(o.len || 900, nw.L), u0 = Math.round(Math.max(0, Math.min(nw.L - len, nw.t * nw.L - len / 2)) / 5) * 5;   /* 線・面の物は長さそのまま */
      drag.to = { wall: nw.w.id, u: u0, side: nw.w.t === "p" ? side : null };
      S2("line", { x1: nw.w.a[0] + nw.w.ux * u0 + nx * 60, y1: nw.w.a[1] + nw.w.uy * u0 + ny * 60, x2: nw.w.a[0] + nw.w.ux * (u0 + len) + nx * 60, y2: nw.w.a[1] + nw.w.uy * (u0 + len) + ny * 60, stroke: "#2563B0", "stroke-width": 6, "stroke-opacity": ".5", "vector-effect": "non-scaling-stroke" });
      wallDims55(nw.w, u0, u0 + len, side, "");   /* CAD-1055 */
      return;
    }
    var dx = p[0] - drag.p0[0], dy = p[1] - drag.p0[1], nx2 = o.x + dx, ny2 = o.y + dy;
    if (drag.t0 === "k"){ var mg62 = magnet62(nx2, ny2, (typeof tkExt === "function") ? tkExt(o) : [300, 300], o); nx2 = mg62[0]; ny2 = mg62[1]; }   /* CAD-1062：壁の面で一度止まる */
    if (drag.t0 === "k" && !in64(nx2, ny2)){   /* CAD-1064：棚・設備は家の外には置けない（外壁の外側に付くのはあり得ない） */
      var ex64 = (typeof tkExt === "function") ? tkExt(o) : [300, 300]; drag.to = null;
      S2("rect", { x: nx2 - ex64[0], y: ny2 - ex64[1], width: 2 * ex64[0], height: 2 * ex64[1], fill: "rgba(198,40,40,.15)", stroke: "#C62828", "stroke-width": 1.5, "stroke-dasharray": "6 4", "vector-effect": "non-scaling-stroke" });
      say("⚠ 家の外には置けません（" + name59({ t: "k", i: drag.i }) + "は部屋の中の物です。離すと元の所に戻ります）"); return;
    }
    if (drag.t0 === "lt"){ try {   /* CAD-1172（翔伍 12/16「ダウンライトもバラバラに置けてしまうから通りとか」）：同じ部屋のほかの照明と縦・横がそろう所に吸い付き、通りの点線を出す（立体と同じ） */
      var th72 = (window.MADO && MADO.read().things) || [], me72 = th72.filter(function(t){ return t.list === "lights" && t.i === drag.i; })[0], M72 = 80, gx = null, gy = null, ox = [], oy = [];
      th72.forEach(function(t){ if (t.list !== "lights" || t === me72 || t.state === "remove" || typeof t.x !== "number") return; if (me72 && me72.room != null && t.room !== me72.room) return;
        if (Math.abs(t.x - nx2) < M72 && (gx == null || Math.abs(t.x - nx2) < Math.abs(gx - nx2))) gx = t.x; if (Math.abs(t.y - ny2) < M72 && (gy == null || Math.abs(t.y - ny2) < Math.abs(gy - ny2))) gy = t.y; ox.push(t); });
      if (gx != null) nx2 = gx; if (gy != null) ny2 = gy;
      var dl72 = function(x1, y1, x2, y2){ S2("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: "#2563B0", "stroke-width": 1.2, "stroke-dasharray": "14 4 2 4", "vector-effect": "non-scaling-stroke" }); };
      if (gx != null){ var ys = ox.filter(function(t){ return t.x === gx; }).map(function(t){ return t.y; }).concat([ny2]); dl72(gx, Math.min.apply(null, ys) - 300, gx, Math.max.apply(null, ys) + 300); pita62("lx" + gx); }
      if (gy != null){ var xs = ox.filter(function(t){ return t.y === gy; }).map(function(t){ return t.x; }).concat([nx2]); dl72(Math.min.apply(null, xs) - 300, gy, Math.max.apply(null, xs) + 300, gy); pita62("ly" + gy); }
    } catch(e){} }
    drag.to = { x: nx2, y: ny2 };
    if (drag.t0 === "k"){ var ex = (typeof tkExt === "function") ? tkExt(o) : [300, 300]; freeDims55(nx2, ny2, ex[0], ex[1], "");   /* CAD-1055 */ S2("rect", { x: nx2 - ex[0], y: ny2 - ex[1], width: 2 * ex[0], height: 2 * ex[1], fill: "rgba(37,99,176,.15)", stroke: "#2563B0", "stroke-width": 1.5, "vector-effect": "non-scaling-stroke" }); }
    else { S2("circle", { cx: nx2, cy: ny2, r: o.k === "down" ? 100 : 200, fill: "rgba(37,99,176,.15)", stroke: "#2563B0", "stroke-width": 1.5, "vector-effect": "non-scaling-stroke" }); freeDims55(nx2, ny2, 0, 0, "照明の真ん中まで、"); }   /* CAD-1055 */
  }
  /* 壁を背にする設備は、動かした先で一番近い壁を背にする（今の addEquip の付け方と同じ考え：壁の芯から 壁の半分＋奥行の半分） */
  var BACKED = /^(kitchen|senmen|tearai|geta|senpan|wc|bath|makura|chudan|acout)$/;
  function backTo(o, x, y){
    var P = pts(), L = [], best = null;
    P.forEach(function(a, i){ L.push([a, P[(i + 1) % P.length], 75]); });
    (S.parts2D || []).forEach(function(z){ try { if (typeof pState === "function" && pState(z) === "remove") return; } catch(e){} L.push([[z.x1, z.y1], [z.x2, z.y2], 60]); });
    L.forEach(function(l){ var v = Math.abs(l[0][0] - l[1][0]) < 1, h = Math.abs(l[0][1] - l[1][1]) < 1; if (!v && !h) return; var dd = segD(x, y, l[0], l[1]); if (!best || dd < best.d) best = { d: dd, v: v, a: l[0], b: l[1], tw: l[2] }; });
    var dep = typeof o.d === "number" ? o.d : o.w;
    if (!best || best.d > Math.max(dep, 600) + 200) return null;
    var v = best.v, wp = v ? best.a[0] : best.a[1], lo = v ? Math.min(best.a[1], best.b[1]) : Math.min(best.a[0], best.b[0]), hi = v ? Math.max(best.a[1], best.b[1]) : Math.max(best.a[0], best.b[0]);
    var side = (v ? x : y) >= wp ? 1 : -1, al = v ? y : x; al = (hi - lo < o.w) ? (lo + hi) / 2 : Math.max(lo + o.w / 2, Math.min(hi - o.w / 2, al)); al = Math.round(al / 5) * 5;
    return { dir: v ? (side > 0 ? "w" : "e") : (side > 0 ? "n" : "s"), x: v ? wp + side * (best.tw + dep / 2) : al, y: v ? al : wp + side * (best.tw + dep / 2) };
  }
  function moveOther(d){
    var o = recOf(d.t0, d.i); if (!o || !o.nid) return { ok: false };
    if (d.t0 === "k" && BACKED.test(o.k) && /^[nsew]$/.test(o.dir || "n")){
      var nb = backTo(o, d.to.x, d.to.y);
      if (nb && !in64(nb.x, nb.y)){ say("⚠ 家の外には置けません（" + name59({ t: "k", i: d.i }) + "は部屋の中の物です）"); return { ok: false, why: "outside" }; }   /* CAD-1064 */
      if (nb){
        try {
          pushUndo(); o.dir = nb.dir; o.x = nb.x; o.y = nb.y;
          try { if (typeof tkFit830 === "function" && typeof TKALONG830 !== "undefined" && TKALONG830.has(o.k)){ if (o.k === "makura" || o.k === "chudan") o.w = 99999; tkFit830(o, o.k === "makura" || o.k === "chudan"); } } catch(x){}   /* CAD-1065：動かした先でも、棚は壁いっぱい（内々）、ほかは内々に収める */
          if (typeof moveTenken === "function") moveTenken(o, 0, 0);
          save(); if (typeof drawPlan === "function") drawPlan(); touch(o.nid);
        } catch(e){ warn("設備を動かす", e); return { ok: false }; }
        return { ok: true, dir: o.dir };
      }
    }
    var c = { op: "set", id: o.nid };
    if (d.t0 === "fx"){ c.u = d.to.u; c.wall = d.to.wall; if (d.to.side) c.side = d.to.side; }
    else { c.x = d.to.x; c.y = d.to.y; }
    return wr([c]);
  }
  var FLIPS = [0, 1, 3, 2];
  function flipAt(i){
    var sa = S.sashes[i]; if (!sa) return { ok: false };
    var ty = (typeof typeOf === "function") ? typeOf(sa) : "";
    if (ty !== "door" && ty !== "hiki" && ty !== "closet"){ say("窓の向きは変わりません（つかむと動かせます）"); return { ok: false, why: "win" }; }
    var k = FLIPS.indexOf((sa.flip || 0) & 3), nf = FLIPS[(k + 1) % 4];
    try { pushUndo(); sa.flip = ((sa.flip || 0) & ~3) | nf; save(); if (typeof drawPlan === "function") drawPlan(); touch(sa.nid); } catch(e){ warn("向き", e); return { ok: false }; }
    say("向きを変えました（タップするたびに4通り）");
    return { ok: true, flip: sa.flip };
  }

  /* ===== 5a. 間仕切りを動かす（今の movePart。壁に直角の向きだけ、227.5mmの目） ===== */
  function partNear(p){ var best = -1, bd = 16 * pxmm(); (S.parts2D || []).forEach(function(q, i){ var d = segD(p[0], p[1], [q.x1, q.y1], [q.x2, q.y2]); if (d < bd){ bd = d; best = i; } }); return best; }
  function startPdrag(i, p, pid){
    var q = S.parts2D[i]; if (!q) return;
    var id = pid; if (id == null){ var ks = Object.keys(downs); id = ks.length ? +ks[ks.length - 1] : null; }
    try { if (id != null) A.mid.setPointerCapture(id); } catch(x){}
    pdrag = { id: id, q: q, p0: p, horiz: Math.abs(q.y1 - q.y2) < 1, d: 0 };
  }
  function movePdrag(e){
    var p = toPlan(e); if (!p || !pdrag) return; var q = pdrag.q, b = bbox();
    var raw = pdrag.horiz ? p[1] - pdrag.p0[1] : p[0] - pdrag.p0[0], base = pdrag.horiz ? q.y1 : q.x1;
    var to = (typeof gSnap === "function") ? gSnap(base + raw, pdrag.horiz ? b.y0 : b.x0) : Math.round((base + raw) / 227.5) * 227.5;
    pdrag.d = to - base; pdragShow55();   /* CAD-1055：影・寸法・つながった壁 */
  }
  /* T字でつながった間仕切りの端を一緒に動かす。horiz＝動かした壁が横向き、c0→c1＝壁の線の位置、span＝動かす前の壁の範囲 */
  function followEnds(q, horiz, c0, c1, span){
    var moved = 0;
    (S.parts2D || []).forEach(function(r, j){
      if (r === q) return;
      var rh = Math.abs(r.y1 - r.y2) < 1; if (rh === horiz) return;   /* 直角の壁だけ */
      ["1", "2"].forEach(function(k){
        var ex = r["x" + k], ey = r["y" + k], on = horiz ? (Math.abs(ey - c0) < 1 && ex >= span[0] - 1 && ex <= span[1] + 1) : (Math.abs(ex - c0) < 1 && ey >= span[0] - 1 && ey <= span[1] + 1);
        if (!on) return;
        var o = k === "1" ? "2" : "1", nl = horiz ? Math.abs(r["y" + o] - c1) : Math.abs(r["x" + o] - c1);
        var crosses = horiz ? ((r["y" + o] - c0) * (r["y" + o] - c1) < 0) : ((r["x" + o] - c0) * (r["x" + o] - c1) < 0);
        if (nl < 100 || crosses) return;                                  /* 向こう側の端を越える・短くなりすぎる時は、伸び縮みさせない */
        var sx = r.x1, sy = r.y1, L0 = Math.hypot(r.x2 - r.x1, r.y2 - r.y1) || 1, ux = (r.x2 - r.x1) / L0, uy = (r.y2 - r.y1) / L0;
        var keep = (S.sashes || []).filter(function(sa){ return sa.host && sa.host.t === "p" && sa.host.i === j && typeof sa.pos === "number"; }).map(function(sa){ return [sa, sx + ux * sa.pos, sy + uy * sa.pos]; });
        if (horiz) r["y" + k] = c1; else r["x" + k] = c1;
        var L1 = Math.hypot(r.x2 - r.x1, r.y2 - r.y1) || 1, vx = (r.x2 - r.x1) / L1, vy = (r.y2 - r.y1) / L1;
        keep.forEach(function(t){ var np = (t[1] - r.x1) * vx + (t[2] - r.y1) * vy; t[0].pos = Math.max(0, Math.min(L1 - (t[0].w || 0), Math.round(np / 2.5) * 2.5)); });   /* ドア・窓は元の場所に */
        moved++;
      });
    });
    return moved;
  }
  function endPdrag(commit){
    var d = pdrag; pdrag = null; clearOv(); if (!d || !commit || Math.abs(d.d) < 1) return { ok: false };
    var q = d.q; if ((S.parts2D || []).indexOf(q) < 0){ q = (S.parts2D || []).filter(function(r){ return d.q.nid && r.nid === d.q.nid; })[0]; if (!q) return { ok: false }; }   /* CAD-1055：2階建ての読み直しで入れ替わっていても nid で */
    try {
      pushUndo(); var x1 = q.x1, y1 = q.y1;
      if (typeof movePart === "function") movePart(q, d.horiz ? 0 : d.d, d.horiz ? d.d : 0); else { if (d.horiz){ q.y1 += d.d; q.y2 += d.d; } else { q.x1 += d.d; q.x2 += d.d; } }
      if (q.x1 === x1 && q.y1 === y1){ undoStack.pop(); say("そこへは動かせません"); return { ok: false }; }
      followEnds(q, d.horiz, d.horiz ? y1 : x1, d.horiz ? q.y1 : q.x1, [Math.min(d.horiz ? x1 : y1, d.horiz ? x1 + (q.x2 - q.x1) : y1 + (q.y2 - q.y1)), Math.max(d.horiz ? x1 : y1, d.horiz ? x1 + (q.x2 - q.x1) : y1 + (q.y2 - q.y1))]);
      save(); if (typeof drawPlan === "function") drawPlan(); touch(q.nid);
    } catch(e){ warn("間仕切りを動かす", e); return { ok: false }; }
    say("間仕切りを動かしました（戻すで戻せます）");
    return { ok: true };
  }

  /* ===== 5b. 間仕切り（今の②間取りの pdFinish と同じ計算） ===== */
  function finishPart(P){
    if (!appOk()) return { ok: false, why: "no-app" };
    var f = null; try { f = HB.__pdFinish127; } catch(e){}
    if (typeof f !== "function"){ say("間仕切りを描く部品が見つかりません"); return { ok: false, why: "no-pd" }; }
    var n0 = (S.parts2D || []).length, r0 = rev();
    HB.__pdNear1057 = 110;   /* CAD-1057：端は 227.5 の目に止める。壁へ吸い付くのは 110mm 以内（前は 450mm で、壁から 227.5 の所に描けなかった） */
    try { f(P); } catch(e){ HB.__pdNear1057 = 0; warn("pdFinish", e); say("間仕切りを入れられませんでした"); return { ok: false, why: "error" }; }
    HB.__pdNear1057 = 0;
    var n1 = (S.parts2D || []).length;
    if (n1 <= n0 && rev() === r0) return { ok: false, why: "none" };   /* 短すぎる・外だけ等。理由はアプリのお知らせ（同じ言葉）がこの画面にも出る */
    S.parts2D.slice(n0).forEach(function(q){ touch(q.nid); });
    refresh();
    return { ok: true, added: n1 - n0 };
  }

  /* ===== 6. 消す（物をタップ＝今の②間取りの「消す」／外壁の線＝今の②寸法の「消す」） ===== */
  function segDist2(pt, a, b){ return segD(pt[0], pt[1], a, b); }
  function fxPts(){   /* 壁の物の、図面での位置（新しい図面の記号と同じ置き方）。点の物は点、線・面・壁1面の物は線分 */
    var out = [], r = rd(); if (!r || !r.ok) return out; var W = Object.create(null);
    (r.walls || []).forEach(function(w){ if (w.id) W[w.id] = w; });
    (r.things || []).forEach(function(t){
      if (t.list !== "fx") return;
      var w = W[t.wall]; if (!w) return; var side = t.side || w.inner || 1, nx = -w.uy * side, ny = w.ux * side, th = (w.th || 120) / 2, typ = fxType(t.kind);
      if (typ === "pt"){ if (typeof t.u !== "number") return; out.push({ i: t.i, x: w.a[0] + w.ux * t.u + nx * (th + 95), y: w.a[1] + w.uy * t.u + ny * (th + 95) }); return; }
      var u0 = typeof t.u === "number" ? t.u : 0, len = typeof t.len === "number" ? t.len : (w.len || 0), off = th + 60;
      out.push({ i: t.i, seg: true, a: [w.a[0] + w.ux * u0 + nx * off, w.a[1] + w.uy * u0 + ny * off], b: [w.a[0] + w.ux * (u0 + len) + nx * off, w.a[1] + w.uy * (u0 + len) + ny * off], len: len, whole: typ === "wall" });
    });
    return out;
  }
  function thingAt(pt, only, all){   /* 今の pickCands と同じ顔ぶれ・同じ近さの考え方（近さは新しい図面の指の大きさで測る）。only＝その種類だけ */
    var rad = 26 * pxmm(), c = [];
    try {
      var near = Math.max(260, 12 * pxmm());   /* CAD-680：照明と電気の記号は小さいので、今の ltNear と同じ260mm（最低12px）で当てる */
      fxPts().forEach(function(q){ var d = q.seg ? segD(pt[0], pt[1], q.a, q.b) : Math.hypot(q.x - pt[0], q.y - pt[1]); if (d < near) c.push({ t: "fx", i: q.i, d: Math.max(0, d - 40), whole: !!q.whole }); });
      (S.sashes || []).forEach(function(sa, i){
        if (!sa.drawn || !sa.host || typeof hostSeg !== "function") return; var seg = hostSeg(sa.host); if (!seg) return;
        var L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
        var a = [seg[0][0] + u[0] * sa.pos, seg[0][1] + u[1] * sa.pos], b = [a[0] + u[0] * sa.w, a[1] + u[1] * sa.w], d = segDist2(pt, a, b);
        if (typeof typeOf === "function" && typeOf(sa) === "door"){ var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d = Math.min(d, Math.max(0, Math.hypot(pt[0] - m[0], pt[1] - m[1]) - sa.w * 0.45)); }
        if (d < rad) c.push({ t: "o", i: i, d: d });
      });
      (S.parts2D || []).forEach(function(q, i){ var d = segDist2(pt, [q.x1, q.y1], [q.x2, q.y2]); if (d < rad * 1.3) c.push({ t: "p", i: i, d: d }); });
      (S.tenken || []).forEach(function(o, i){ var e = (typeof tkExt === "function") ? tkExt(o) : [300, 300], d = Math.max(0, Math.abs(pt[0] - o.x) - e[0], Math.abs(pt[1] - o.y) - e[1]); if (d < rad) c.push({ t: "k", i: i, d: d + 1 }); });
      (S.tare || []).forEach(function(q, i){ var d = segDist2(pt, [q.x1, q.y1], [q.x2, q.y2]); if (d < rad * 1.3) c.push({ t: "r", i: i, d: d + 2 }); });
      (S.lights || []).forEach(function(l, i){ var d; if (l.k === "rail"){ var L = l.len || 1500, hz = l.dir !== "v"; d = segD(pt[0], pt[1], hz ? [l.x - L / 2, l.y] : [l.x, l.y - L / 2], hz ? [l.x + L / 2, l.y] : [l.x, l.y + L / 2]); } else d = Math.hypot(l.x - pt[0], l.y - pt[1]); if (d < near) c.push({ t: "lt", i: i, d: d }); });
    } catch(e){ warn("thingAt", e); }
    if (only) c = c.filter(function(q){ return q.t === only; });
    c.sort(function(p, q){ return p.d - q.d; });
    if (all) return c;   /* CAD-1059：［つかむ］で候補を順に切り替える */
    return c[0] || null;
  }
  function delThing(pk){   /* 今の②間取りの「消す」と同じ消し方 */
    try {
      pushUndo();
      if (pk.t === "p") delPart(pk.i);
      else if (pk.t === "o"){ S.sashes.splice(pk.i, 1); save(); }
      else if (pk.t === "k"){ S.tenken.splice(pk.i, 1); save(); }
      else if (pk.t === "r"){ S.tare.splice(pk.i, 1); save(); }
      else if (pk.t === "lt"){ S.lights.splice(pk.i, 1); save(); }
      else if (pk.t === "fp"){ S.tatami.splice(pk.i, 1); try { if (typeof fixAssign === "function") fixAssign(); } catch(x){} save(); }   /* CAD-1092 */
      else if (pk.t === "rm"){ S.rm1039.splice(pk.i, 1); save(); }   /* CAD-1092 */
      else if (pk.t === "fx"){ undoStack.pop(); var fo = (S.fx || [])[pk.i], m = mado(); if (!fo || !fo.nid || !m) return { ok: false }; var r0 = m.write([{ op: "remove", id: fo.nid }]); if (!r0 || !r0.ok){ say("消せませんでした"); return { ok: false }; } }   /* 電気は書く窓口で消す（窓口が戻す用の控えを取るので、先に取った控えは返す） */
      try { sel = null; } catch(x){}
      if (typeof drawPlan === "function") drawPlan();
    } catch(e){ warn("消す（物）", e); return { ok: false }; }
    say("消しました（戻すで戻せます）");
    return { ok: true, t: pk.t };
  }
  function segD(x, y, a, b){ var ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey, t = L2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)) : 0; return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); }
  function edgeAt(p){ var P = pts(), n = P.length, best = -1, bd = 16 * pxmm(), i, d; for (i = 0; i < n; i++){ d = segD(p[0], p[1], P[i], P[(i + 1) % n]); if (d < bd){ bd = d; best = i; } } return best; }
  function tapEdge(e, sel0){
    if (!appOk()) return { ok: false };
    var p = toPlan(e); if (!p) return { ok: false };
    var pk = thingAt(p), i = pk ? -1 : edgeAt(p);
    if (!pk && i < 0) return { ok: false, why: "nothing" };
    setTimeout(function(){ try { var z = zumen(); if (z) z.select(sel0); } catch(x){} }, 0);   /* 図面の「部屋を選ぶ」タップは打ち消す */
    return pk ? delThing(pk) : toggle(i);
  }
  function toggle(i){
    if (!appOk() || !(i >= 0) || !S.edges[i]) return { ok: false };
    try { pushUndo(); S.noWall = (S.noWall === i) ? -1 : i; save(); if (typeof drawPlan === "function") drawPlan(); } catch(e){ warn("消す", e); return { ok: false }; }
    say(S.noWall >= 0 ? "辺" + (i + 1) + "の壁を消しました（開放）" : "壁を戻しました");
    return { ok: true, noWall: S.noWall };
  }

  /* ===== 7. 見張り ===== */
  function sync(){
    if (!sw()){ detach(); return; }
    if (!zopen()){ if (A && tool) off(true); document.body.classList.remove("k2z"); return; }   /* CAD-682：閉じたら、選ぶ画面・数字パッドを手前に出す印も外す */
    if (attach()) refresh();
  }
  document.addEventListener("click", function(e){ var t = e.target; if (A && tool && t && t.closest && t.closest("#kakuRedraw")) off(true); }, true);   /* 描き直すを押したら道具を置く */
  window.addEventListener("walk2-switch", function(e){ if (!(e && e.detail && e.detail.on)) detach(); setTimeout(sync, 0); });
  window.addEventListener("mado-change", function(){ if (A) setTimeout(function(){ if (A && zopen()) refresh(); }, 40); });
  setInterval(function(){ if (sw()) sync(); else if (A) detach(); }, 500);

  /* CAD-1047：置いた・消した時の音と、［同じ物］で持った物の商品・色・大きさを写す（置く・消すの入口はすべてここを通る） */
  (function(){
    var cp = function(kind, r){ var c = spec && spec.copy1047; if (!c || !r || !r.ok) return; try {
        var o = null;
        if (kind === "sa") o = (S.sashes || [])[r.i != null ? r.i : (S.sashes || []).length - 1];
        else if (kind === "tk") o = (S.tenken || [])[r.i != null ? r.i : (S.tenken || []).length - 1];
        else { var id = r.r && r.r.ids && r.r.ids[0], L = kind === "fx" ? S.fx : S.lights; o = id ? (L || []).filter(function(x){ return x && x.nid === id; })[0] : null; if (!o && L && L.length) o = L[L.length - 1]; }
        if (o){ Object.assign(o, JSON.parse(JSON.stringify(c))); save(); if (typeof drawPlan === "function") drawPlan(); }
      } catch(e){ warn("同じ物", e); } };
    var wrap = function(f, kind){ return function(){ var r = f.apply(this, arguments); if (kind === "del"){ if (r && r.ok) try { window.SND1047 && SND1047.play("del"); } catch(e){} return r; } cp(kind, r); if (r && r.ok) try { window.SND1047 && SND1047.play("put"); } catch(e){} return r; }; };
    place = wrap(place, "sa"); placeTk = wrap(placeTk, "tk"); placeFx = wrap(placeFx, "fx"); placeLt = wrap(placeLt, "lt"); delThing = wrap(delThing, "del");
  })();
  window.KAKU2 = {
    v: VER, stage: "描く2",
    thingAt: function(x, y, only){ try { return thingAt([x, y], only) || null; } catch(e){ return null; } }, del: function(pk){ return pk ? delThing(pk) : { ok: false } },   /* CAD-788：長押しのメニュー（何を押したか・消す） */
    state: function(){ return { attached: !!A, usable: usable(), tool: tool, preview: prev ? { mode: prev.mode, w: prev.w, h: prev.h } : null, noWall: (typeof S !== "undefined" && S) ? S.noWall : null }; },
    pick: pick, off: function(){ return off(); }, ok: ok,
    /* 検査用：図面の座標（mm）で、なぞった線・タップを渡す */
    trace: function(P){ if (!A || !tool || tool === "put" || !Array.isArray(P)) return { ok: false }; return tool === "wall" ? finishWall(P) : finishEra2(P); },
    tapEdge: function(i){ if (!A || tool !== "era") return { ok: false }; return toggle(i); },
    puts: function(){ return PUTS; }, movePartBy: function(q, d){ if (!q || !(Math.abs(d) >= 1)) return { ok: false }; pdrag = { q: q, horiz: Math.abs(q.y1 - q.y2) < 1, d: d }; return endPdrag(true); },   /* CAD-703：内側の寸法の数字から（吸い付けない・T字も一緒） */ fxAt: function(x, y){ if (!A) return -1; var pk = thingAt([x, y], "fx"); return pk ? pk.i : -1; },   /* CAD-699：触って候補（KOHO）が同じ一覧・同じ名前を使う */
    movePartBy: movePartBy, partRef: partRef, partEnds: partEnds, snapEnd: snapEnd, setPartEnd: setPartEnd,
    choose: chooseSpec, put: choosePut, specPut: function(put, k, label){ spec = { put: put, k: k, label: label || k }; tool = "put"; refresh(); pick2put(); return spec; },
    spec: function(o){ if (o && typeof o === "object"){ spec = o; tool = "put"; refresh(); pick2put(); } return spec; },
    clashOf: function(id){ return clashOf(id); },
    clashMsg: clashMsg, fxWhyAt: fxWhyAt,
    acc829: function(p, pat){ return acc829(p, pat); },
    placeAt: function(x, y){ if (!A || tool !== "put" || !spec) return { ok: false }; var p = [x, y]; return !spec.put ? place(p) : spec.put === "lt" ? placeLt(p) : spec.put === "fx" ? placeFx(p) : spec.put === "kan" ? kanAt1140(p) : placeTk(p); },
    moveSash: function(i, wallId, pos, host){ return moveTo(i, { wall: wallId, pos: pos, host: host }); }, flip: function(i){ return flipAt(i); },
    eraCands: function(x, y){ return cands59([x, y]).map(function(c){ return { t: c.t, i: c.i, name: name59(c) }; }); },   /* CAD-1092：検査用 */
    tapAt: function(x, y){ if (!A || tool !== "era") return { ok: false }; var pk = cands59([x, y])[0]; return pk ? delThing(pk) : { ok: false, why: "nothing" }; }
  };
})();
