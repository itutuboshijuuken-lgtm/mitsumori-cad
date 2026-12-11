
/* CAD-128: 消しゴム(49) / 全部閉じる(50) / 全画面・図面だけ表示(51) / 横向き補助(48) */
(function(){
  "use strict";
  var css = [
    /* item 48: compact chrome in landscape so the canvas gets the height */
    "@media (orientation: landscape) and (max-height: 600px){",
    " .top .bar{padding:3px 12px 2px}",
    " .top .bar button{min-height:30px}",
    " .top h1{font-size:14px}",
    " .steps{padding:2px 6px 3px}",
    " .steps button{min-height:26px!important;font-size:11px;padding:3px 2px}",
    " .steps button b{display:inline;font-size:10px;margin:0 2px 0 0}",
    " #tradeRow{padding:0 12px 2px}",
    " #tradeRow button{min-height:22px;font-size:12px}",
    " #stM{padding:3px 4px calc(3px + env(safe-area-inset-bottom,0px));gap:3px}",
    " #stM .mtools{gap:3px}",
    " #stM .modeSeg button{min-height:26px;height:26px;font-size:12px}",
    " .mrow button{min-height:27px;font-size:12px}",
    " #planBar{min-height:30px}",
    " #planBar button{width:32px;height:32px;font-size:15px}",
    " #planBar #delToolBtn,#planBar #nazoruBtn,#planBar #eraToolBtn,#planBar #fsBtn{width:auto;height:32px}",
    "}",
    /* planBar new buttons */
    "#planBar{gap:4px}",
    "#planBar #eraToolBtn,#planBar #fsBtn{width:auto;padding:0 5px;font-size:11px}",
    "#planBar #eraToolBtn[aria-pressed=\"true\"]{background:var(--ai);color:#fff;border-color:var(--ai)}",
    /* item 51: drawing-only / full-screen */
    "body.fsDraw{--hdrH:0px}",
    "body.fsDraw header.top{display:none!important}",
    /* CAD-150: 全画面は「見るだけ」ではなく作業場。間取りの道具帯と #planBar は隠さず、図面の上に透明に浮かせる（CAD-144の方針）。#slotM を #stM いっぱいに広げ、道具帯の余白は pointer-events を通して指描きを妨げない */
    "body.fsDraw #stM #slotM{position:absolute;inset:0;z-index:0}",
    "body.fsDraw #stM .mtools{margin-top:calc(env(safe-area-inset-top,0px) + 52px)}",
    "body.fsDraw.mSel #stM #planBar{margin-top:calc(env(safe-area-inset-top,0px) + 52px)}",
    "body.fsDraw #stM .mtools,body.fsDraw #stM #planBar{position:relative;z-index:9;background:transparent;pointer-events:none}",
    "body.fsDraw #stM .mtools .seg{background:transparent}",
    "body.fsDraw #stM .mtools button,body.fsDraw #stM #planBar button{pointer-events:auto}",
    "body.fsDraw #stM #floorPanel>div{background:rgba(255,255,255,.55);border-radius:4px;padding:1px 4px}",
    "body.fsDraw #st2 .modeSeg,body.fsDraw #st2 #zRow,body.fsDraw #st2 .hint,body.fsDraw #st2 #edgeList,body.fsDraw #st2 #dimStatus,body.fsDraw #st2 #areaBox,body.fsDraw #st2 .flowNext,body.fsDraw #st2 #dimNote575{display:none!important}",
    /* item 50: close-all float (above sheets: pad40 modal45 ask200 pro300; below tutorial 99996+) */
    "#closeAllFloat{position:fixed;right:10px;top:calc(var(--hdrH,100px) + 6px);z-index:9000;min-height:44px;padding:0 16px;border-radius:22px;border:2px solid #37474F;background:transparent;color:#37474F;font-size:14px;font-weight:900}",
    /* CAD-145: 全画面中は「閉じる」を右上に置く（旧「戻す」ピルの位置。戻すは廃止し、閉じるに統一） */
    "body.fsDraw #closeAllFloat{top:calc(env(safe-area-inset-top,0px) + 8px)}",
    /* item 49: eraser armed -> plan svg takes the drag */
    "body.eratool #slotM .card,body.eratool #slotM svg{touch-action:none!important}"
  ].join("\n");
  var sty = document.createElement("style"); sty.id = "cad128Sty"; sty.textContent = css;
  document.head.appendChild(sty);

  /* ---------------- item 49: eraser ---------------- */
  HB.__eraTool = false;
  var ERA_R = 180;               /* brush radius, mm */
  var eraInk = null;             /* active rub stroke */
  function eraBtn(){ return document.getElementById("eraToolBtn"); }
  function eraPaint(){
    var b = eraBtn(); if (!b) return;
    if (HB.__eraTool){ b.classList.add("armBlink"); b.setAttribute("aria-pressed", "true"); }
    else { b.classList.remove("armBlink"); b.setAttribute("aria-pressed", "false"); }
  }
  function eraOff(silent){
    if (eraInk){ try{ eraInk.el.remove(); }catch(e){} eraInk = null; }
    if (!HB.__eraTool) return;
    HB.__eraTool = false;
    document.body.classList.remove("eratool");
    eraPaint();
    if (!silent){ try{ drawToolsUI(); }catch(e){} }
  }
  HB.__eraOff = eraOff;
  /* CAD-153: ピンチ確定時に消しゴムの途中なぞりだけを取り消す（道具自体は落とさない）。
     なぞり途中で既に消えた分は、ゲート側の undo 巻き戻しで戻る。 */
  HB.__eraCancel153 = function(){ if (eraInk){ try { eraInk.el.remove(); } catch(e){} eraInk = null; } };
  function eraOn(){
    try{ if (HB.__delMode && HB.__delSet) HB.__delSet(false); }catch(e){}
    try{ if (HB.__partDrawOff) HB.__partDrawOff(true); }catch(e){}
    try{ if (typeof enclMode !== "undefined" && enclMode) enclOff(); }catch(e){}
    try{ ltTool = null; }catch(e){}
    try{ tool = null; }catch(e){}
    try{ sel = null; }catch(e){}
    HB.__eraTool = true;
    document.body.classList.add("eratool");
    eraPaint();
    try{ drawToolsUI(); }catch(e){}
    toast("消しゴム：線をなぞると消えます");
  }
  var eb0 = eraBtn();
  if (eb0) eb0.onclick = function(){ if (HB.__eraTool) eraOff(false); else eraOn(); };

  function applyErase(mmPts){
    var parts = S.parts2D || [];
    if (!parts.length || !mmPts.length) return;
    var out = [], pieceMap = {}, changed = false;
    parts.forEach(function(q, idx){
      var a = [q.x1, q.y1], c = [q.x2, q.y2];
      var L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 1){ out.push(q); pieceMap[idx] = [{ ni: out.length - 1, s: 0, e: L }]; return; }
      var iv = [];
      mmPts.forEach(function(p){
        var r = segDist(p, a, c);
        if (r.d < ERA_R){ var half = Math.sqrt(ERA_R * ERA_R - r.d * r.d); iv.push([Math.max(0, r.t * L - half), Math.min(L, r.t * L + half)]); }
      });
      if (!iv.length){ out.push(q); pieceMap[idx] = [{ ni: out.length - 1, s: 0, e: L }]; return; }
      changed = true;
      iv.sort(function(x, y){ return x[0] - y[0]; });
      var merged = [iv[0].slice()];
      for (var k = 1; k < iv.length; k++){ var last = merged[merged.length - 1]; if (iv[k][0] <= last[1]) last[1] = Math.max(last[1], iv[k][1]); else merged.push(iv[k].slice()); }
      var pieces = [], cur = 0;
      merged.forEach(function(m){ if (m[0] - cur >= 100) pieces.push([cur, m[0]]); cur = Math.max(cur, m[1]); });
      if (L - cur >= 100) pieces.push([cur, L]);
      var ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L, recs = [];
      pieces.forEach(function(pc){
        var nq = Object.assign({}, q);
        nq.x1 = Math.round((a[0] + ux * pc[0]) * 2) / 2; nq.y1 = Math.round((a[1] + uy * pc[0]) * 2) / 2;
        nq.x2 = Math.round((a[0] + ux * pc[1]) * 2) / 2; nq.y2 = Math.round((a[1] + uy * pc[1]) * 2) / 2;
        out.push(nq); recs.push({ ni: out.length - 1, s: pc[0], e: pc[1] });
      });
      pieceMap[idx] = recs;
    });
    if (!changed) return false;
    pushUndo();
    /* remap sashes hosted on partitions (delPart pattern, extended for splits) */
    (S.sashes || []).forEach(function(sa){
      if (!sa.host || sa.host.t !== "p") return;
      var recs = pieceMap[sa.host.i];
      if (!recs){ sa.__drop128 = true; return; }
      if (recs.length === 1 && recs[0].s === 0){ sa.host.i = recs[0].ni; return; } /* untouched or pure shift */
      var s0 = sa.pos || 0, s1 = s0 + (sa.w || 0), best = null, bestOv = 0;
      recs.forEach(function(rc){ var ov = Math.min(s1, rc.e) - Math.max(s0, rc.s); if (ov > bestOv){ bestOv = ov; best = rc; } });
      if (!best){ sa.__drop128 = true; return; }
      sa.host.i = best.ni; sa.pos = Math.max(0, s0 - best.s);
    });
    S.sashes = (S.sashes || []).filter(function(sa){ return !sa.__drop128; });
    S.parts2D = out;
    try{ sel = null; }catch(e){}
    save(); drawPlan();
    return true;
  }
  HB.__eraParts128 = applyErase;   /* CAD-774：新しい図面の消しゴム（なぞった所の間仕切りだけ消す）が使う */
  var slot = document.getElementById("slotM");
  if (slot){
    slot.addEventListener("pointerdown", function(e){
      if (!HB.__eraTool || !HB.__pageM || !S.edges) return;
      if (e.target.closest && e.target.closest("button")) return;
      if (typeof enclMode !== "undefined" && enclMode) return;
      if ((typeof tatMode !== "undefined" && tatMode) || (typeof eraMode !== "undefined" && eraMode)) return;
      if (HB.__delMode || HB.__partDraw) return;
      if (e.isPrimary === false) return;
      e.preventDefault(); e.stopPropagation();
      try{ slot.setPointerCapture(e.pointerId); }catch(er){}
      var p = planPt(e);
      eraInk = { id: e.pointerId, sv: [p], mm: [toMM(p)] };
      var pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      pl.id = "eraInk"; pl.setAttribute("fill", "none"); pl.setAttribute("stroke", "#C62828");
      pl.setAttribute("stroke-width", "12"); pl.setAttribute("stroke-linecap", "round");
      pl.setAttribute("stroke-linejoin", "round"); pl.setAttribute("stroke-opacity", ".35");
      pl.setAttribute("points", p[0] + "," + p[1]);
      document.getElementById("plan").appendChild(pl); eraInk.el = pl;
    }, true);
    slot.addEventListener("pointermove", function(e){
      if (!eraInk || e.pointerId !== eraInk.id) return;
      e.preventDefault();
      var p = planPt(e), last = eraInk.sv[eraInk.sv.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5) return;
      eraInk.sv.push(p); eraInk.mm.push(toMM(p));
      eraInk.el.setAttribute("points", eraInk.sv.map(function(q){ return q[0] + "," + q[1]; }).join(" "));
    }, true);
    function eraEnd(e){
      if (!eraInk || e.pointerId !== eraInk.id) return;
      var mm = eraInk.mm.slice();
      try{ eraInk.el.remove(); }catch(er){}
      eraInk = null;
      applyErase(mm);
    }
    slot.addEventListener("pointerup", eraEnd, true);
    slot.addEventListener("pointercancel", eraEnd, true);
  }

  /* ---------------- item 51: full-screen / drawing-only ---------------- */
  var fsState = "off"; /* off | auto | manual */
  HB.__fsState = function(){ return fsState; };
  function afterFs(){
    HB.__pinH = 0;
    try{ var hd = document.querySelector("header.top"); document.documentElement.style.setProperty("--hdrH", (document.body.classList.contains("fsDraw") ? 0 : (hd ? hd.offsetHeight : 100)) + "px"); }catch(e){}
    try{ drawPlan(); }catch(e){}
    syncFloats();
  }
  function fsEnter(kind){
    if (fsState !== "off"){ if (kind === "manual") fsState = "manual"; else if (kind === "work" && fsState === "auto") fsState = "work"; syncFloats(); return; }
    fsState = kind;
    document.body.classList.add("fsDraw");
    afterFs();
  }
  function fsExit(){
    if (fsState === "off") return;
    fsState = "off";
    document.body.classList.remove("fsDraw");
    afterFs();
  }
  HB.__fsExit = fsExit;
  /* CAD-150: 入口（壁を描く／選んで置く／床の仕様）から全画面の作業場へ入る */
  HB.__fsEnterWork = function(){ fsEnter("work"); };
  function disarmCovered(){
    try{ if (HB.__partDrawOff) HB.__partDrawOff(true); }catch(e){}
    eraOff(true);
    try{ if (HB.__delMode && HB.__delSet) HB.__delSet(false); }catch(e){}
    try{ if (typeof enclMode !== "undefined" && enclMode) enclOff(); }catch(e){}
  }
  var fsB = document.getElementById("fsBtn");
  if (fsB) fsB.onclick = function(){ if (fsState === "off") fsEnter("manual"); else fsExit(); };
  var zFsB = document.getElementById("zFs");
  if (zFsB) zFsB.onclick = function(){ if (fsState === "off") fsEnter("manual"); else fsExit(); };

  /* CAD-145: 全画面の「戻す」ピルは廃止。全画面から戻るのも下の「閉じる」が担う
     （__closeAll は fsExit＋道具の解除を含む）。 */

  /* ---------------- item 50: close all ---------------- */
  HB.__closeAll = function(){
    fsExit();
    disarmCovered();
    try{ closePad(); }catch(e){}
    try{ var m = document.getElementById("modal"); if (m) m.hidden = true; }catch(e){}
    try{ var ps = document.getElementById("proSheet"); if (ps) ps.style.display = "none"; }catch(e){}
    try{ var ao = document.getElementById("askOv"); if (ao){ ao.style.display = "none"; ao.hidden = true; } }catch(e){}
    try{ var dl = document.getElementById("drawnList"), sm = document.getElementById("stM"); if (dl){ dl.hidden = true; if (sm && dl.parentNode !== sm) sm.appendChild(dl); } }catch(e){}
    try{ document.querySelectorAll("details.mo[open]").forEach(function(d){ d.removeAttribute("open"); }); }catch(e){}
    try{ sel = null; }catch(e){}
    try{ drawPlan(); }catch(e){}
    syncFloats();
  };
  var cab = document.createElement("button");
  cab.id = "closeAllFloat"; cab.type = "button"; cab.textContent = "閉じる"; cab.style.display = "none";
  cab.onclick = function(){ HB.__closeAll(); };
  document.body.appendChild(cab);

  function syncFloats(){
    var tut = document.body.classList.contains("nbtutRun");
    var showCab = false, base = 24;
    try{
      var m = document.getElementById("modal"), pd2 = document.getElementById("pad"),
          ps = document.getElementById("proSheet"), ao = document.getElementById("askOv"),
          sb = document.getElementById("selBar"), eb = document.getElementById("enclBar");
      if ((m && !m.hidden) || (pd2 && !pd2.hidden) || (ps && ps.style.display && ps.style.display !== "none") ||
          (ao && ao.style.display === "flex") || fsState !== "off") showCab = true;
      if (sb && !sb.hidden){ showCab = true; base = Math.max(base, sb.offsetHeight + 30); }
      if (eb && !eb.hidden){ showCab = true; base = Math.max(base, eb.offsetHeight + 30); }
    }catch(e){}
    cab.style.display = (showCab && !tut) ? "" : "none";
    /* CAD-133: 位置は原則 CSS の top (ステップ帯のすぐ下・右端) が決める。
       間取り (mfull) では道具帯 (#planBar) の下端が状態で上下するため、その下へ逃がす。
       仕様・見積などの先頭にはモード切替の帯があり、右端のボタンが候補位置に来るため、
       最後に「中心が自分の矩形に入る表示中ボタン」の下へ逃がす (実測ドッジ)。
       全画面中は CSS 側 (右上) に任せる。
       CAD-145: シート (モーダル/確認ダイアログ/有料案内) 表示中は、シートが
       下から出る形なので、「閉じる」を画面上の暗幕の帯 (シートより上) に置く。
       現場一覧の「＋ 作る」など、シート内のボタンには一切被らない。 */
    var sheetOpen = false;
    try{ sheetOpen = !!((m && !m.hidden) || (ao && ao.style.display === "flex") || (ps && ps.style.display && ps.style.display !== "none")); }catch(e){}
    if (fsState !== "off") cab.style.top = "";
    else if (sheetOpen){
      /* CAD-258：モーダルのシート表示中は、シートの上端（題字の右）に置く。画面最上部だと
         ヘッダーの「保存」ボタンに重なって見える（Claudeの不具合メモ）ため。 */
      var mb258 = (m && !m.hidden) ? document.getElementById("mbox") : null, mt258 = 0;
      try { if (mb258) mt258 = mb258.getBoundingClientRect().top; } catch(e){}
      cab.style.top = mt258 > 40 ? (mt258 + 8) + "px" : "calc(env(safe-area-inset-top,0px) + 8px)";
    }
    else {
      if (document.body.classList.contains("mfull")){
        var pbr = null;
        try{ var pbEl = document.getElementById("planBar"); if (pbEl) pbr = pbEl.getBoundingClientRect(); }catch(e){}
        cab.style.top = (pbr && pbr.height > 0) ? (pbr.bottom + 6) + "px" : "";
      } else cab.style.top = "";
      if (showCab && !tut){
        try{
          for (var pass = 0; pass < 6; pass++){
            var cr0 = cab.getBoundingClientRect(), nx = 0;
            document.querySelectorAll("button, input, select, textarea").forEach(function(el){
              if (el === cab) return;
              if (el.checkVisibility && !el.checkVisibility()) return;
              var r = el.getBoundingClientRect();
              if (r.width < 2 || r.height < 2) return;
              var cx = r.x + r.width / 2, cy = r.y + r.height / 2;
              if (cx >= cr0.left && cx <= cr0.right && cy >= cr0.top && cy <= cr0.bottom) nx = Math.max(nx, r.bottom + 6);
            });
            if (!nx) break;
            cab.style.top = nx + "px";
          }
        }catch(e){}
      }
    }
    cab.style.bottom = "auto";
  }

  /* ---------------- shared sync: eraser auto-off + FS auto + floats ---------------- */
  function sync128(){
    try{
      if (HB.__eraTool && (HB.__put || (typeof ltTool !== "undefined" && ltTool) || (typeof enclMode !== "undefined" && enclMode) || HB.__partDraw || HB.__delMode || !HB.__pageM)) eraOff(true);
    }catch(e){}
    try{
      var covered = !!(HB.__partDraw || HB.__eraTool || HB.__delMode || (typeof enclMode !== "undefined" && enclMode));
      if (covered && fsState === "off" && !HB.__noAutoFs430 && HB.__pageM && !document.body.classList.contains("nbtutRun") && !(window.__pinchBusy383 && window.__pinchBusy383())) fsEnter("auto");
      else if (!covered && fsState === "auto" && !(window.__pinchBusy383 && window.__pinchBusy383())) fsExit();
      if (fsState !== "off"){ var sm2 = document.getElementById("stM"), s2 = document.getElementById("st2"); if (sm2 && s2 && sm2.hidden && s2.hidden && !(window.__pinchBusy383 && window.__pinchBusy383())) fsExit(); }
    }catch(e){}
    syncFloats();
  }
  /* 旧 drawToolsUI ラッパー（別名 ui0・後段で eraPaint と sync128）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み（後段として取り込み）。
     後段の実体はこの IIFE の局所関数のため、統合側が HB 経由で呼べる様に登録だけ残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__dtPost61 = function(){ try{ eraPaint(); }catch(e){} try{ sync128(); }catch(e){} };
  setInterval(function(){ try{ sync128(); }catch(e){} }, 700);
  syncFloats();
})();
