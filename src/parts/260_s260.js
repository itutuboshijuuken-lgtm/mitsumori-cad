
/* ===== CAD-401 段階B2：手順②「全部の部屋の床」入口＋手順④の部屋チップ =====
   ・手順②に入ったら「全部の部屋の床を決める」入口を出す。シートの中で本物の
     #floorPanel を開き、種類を選ぶと全室へ今までの適用経路（ltPlanClick）で
     付ける。付け方は部屋ごとに付けた場合と完全に同じ（記録・見積が一致する）。
   ・手順④では部屋チップ列を出し、部屋を選ぶと水まわりの種類をその部屋向きに
     絞る。終わった部屋（物を置いた部屋）に✓。「まとめて」で全部出す。
   ・保存キーは追加しない。状態はメモリだけ。 */
(function () {
  "use strict";
  var stM = document.getElementById("stM");
  var guide = document.getElementById("stepGuide400");
  if (!stM || !guide || typeof HB === "undefined") return;

  function stepNow() { try { return HB.__step399 ? HB.__step399() : ""; } catch (e) { return ""; } }
  function onPlan() {
    try {
      if (document.body.classList.contains("nbtutRun")) return false;
      if (typeof HB !== "undefined" && typeof HB.__pageM !== "undefined") return !!HB.__pageM;
      return false;
    } catch (e) { return false; }
  }
  function toast401(msg) { try { if (typeof toast === "function") toast(msg); } catch (e) {} }

  /* ================= 手順②：全部の部屋の床 ================= */
  var row = document.createElement("div");
  row.id = "allFlRow401";
  row.hidden = true;
  row.style.cssText = "padding:2px 10px 6px;background:#fffbe9;";
  var btn = document.createElement("button");
  btn.type = "button"; btn.id = "allFlBtn401"; btn.className = "btn sub";
  btn.style.cssText = "width:100%;padding:9px 6px;font-size:14px;font-weight:700;";
  btn.textContent = "全部の部屋の床を決める";
  row.appendChild(btn);
  guide.parentNode.insertBefore(row, guide.nextSibling);

  var sheet = document.createElement("div");
  sheet.id = "allFlSheet401"; sheet.hidden = true;
  sheet.style.cssText = "position:absolute;left:0;right:0;bottom:0;z-index:9;background:#fff;border-top:2px solid #d8c690;border-radius:14px 14px 0 0;box-shadow:0 -6px 18px rgba(0,0,0,.18);padding:8px 10px calc(10px + env(safe-area-inset-bottom));max-height:40vh;overflow-y:auto;-webkit-overflow-scrolling:touch;";
  var shT = document.createElement("div");
  shT.style.cssText = "font-size:13px;font-weight:700;color:#6b5a2a;margin:0 2px 6px;";
  shT.textContent = "全部の部屋の床（違う部屋は後で部屋ごとに直せます）";
  var shHost = document.createElement("div"); shHost.id = "allFlHost401";
  var shX = document.createElement("button");
  shX.type = "button"; shX.className = "btn sub"; shX.style.cssText = "width:100%;margin-top:8px;padding:8px;";
  shX.textContent = "閉じる";
  sheet.appendChild(shT); sheet.appendChild(shHost); sheet.appendChild(shX);
  stM.appendChild(sheet);

  var panelHome = null; /* 床パネルの戻し先 {parent, next} */
  function parkBack401() {
    var fp = document.getElementById("floorPanel"), fb = document.getElementById("flBranch");
    if (!panelHome) return;
    [fp, fb].forEach(function (el) {
      if (!el) return;
      if (panelHome.next && panelHome.next.parentNode === panelHome.parent) panelHome.parent.insertBefore(el, panelHome.next);
      else panelHome.parent.appendChild(el);
    });
    if (fp) { fp.hidden = true; fp.style.display = "none"; }
    panelHome = null;
  }
  function openSheet401() {
    var fp = document.getElementById("floorPanel"), fb = document.getElementById("flBranch");
    if (!fp) return;
    try { if (typeof HB.__closeRoom176 === "function") HB.__closeRoom176(); } catch (e) {}
    if (!panelHome) panelHome = { parent: fp.parentNode, next: fp.nextSibling };
    shHost.appendChild(fp); if (fb) shHost.appendChild(fb);
    fp.hidden = false; fp.style.display = "flex";
    sheet.hidden = false;
    row.hidden = true;
  }
  function closeSheet401() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    parkBack401();
    sync401();
  }
  shX.addEventListener("click", function () { closeSheet401(); });
  btn.addEventListener("click", function () { openSheet401(); });

  function disarm401() {
    try { HB.__floorArm = null; } catch (e) {}
    try { HB.__zaActive138 = false; } catch (e) {}
    try { HB.__flBlinkChip140 = null; } catch (e) {}
    try { if (typeof HB.__floorPendOff384 === "function") HB.__floorPendOff384(); } catch (e) {}
  }
  function applyAll401(label) {
    var modalWas = false;
    try { var m0 = document.getElementById("modal"); modalWas = !!(m0 && !m0.hidden); } catch (e) {}
    try {
      var R = roomsCalc();
      (R.rooms || []).forEach(function (r) { try { ltPlanClick([r.p[0], r.p[1]]); } catch (e) {} });
    } catch (e) {}
    disarm401();
    closeSheet401();
    try { drawPlan(); } catch (e) {}
    /* 座上げ（flAge）は部屋ごとに畳シートが出る仕様のため、全部付けでは閉じておく */
    if (!modalWas) setTimeout(function () { try { var m = document.getElementById("modal"); if (m && !m.hidden) m.hidden = true; } catch (e) {} }, 260);
    toast401("全部の部屋の床を「" + label + "」にしました");
  }
  /* シート内での選択を拾う。床チップの click は CAD-138 の捕捉リスナーが
     stopImmediatePropagation で止めるため、click では届かない。CAD-384 と同じく
     pointerup の捕捉で先に拾い、138 が構えを作った後に全室へ付ける。
     座上げの仕上げボタンは CAD-176 と同じく click の捕捉で拾う（こちらは止められない）。 */
  document.addEventListener("pointerup", function (ev) {
    if (sheet.hidden) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    var chip = t.closest("#allFlSheet401 [data-flk]");
    if (!chip) return;
    var fk = chip.getAttribute("data-flk");
    if (fk === "za") return; /* 枝分かれ（仕上げ選び）待ち */
    if (fk === "") { setTimeout(function () { disarm401(); closeSheet401(); }, 100); return; }
    var label = (chip.textContent || "").trim();
    setTimeout(function () { if (HB.__floorArm) applyAll401(label); }, 150);
  }, true);
  document.addEventListener("click", function (ev) {
    if (sheet.hidden) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    var zb = t.closest("#flBranch [data-zf]");
    if (!zb || !zb.closest || !document.getElementById("flBranch").closest("#allFlSheet401")) return;
    var lb = (zb.textContent || "").trim();
    setTimeout(function () { if (HB.__floorArm) applyAll401(lb); }, 120);
  }, true);

  /* ================= 手順④：部屋チップ ================= */
  var prow = document.createElement("div");
  prow.id = "putRooms401"; prow.hidden = true; prow.style.display = "none";
  prow.style.cssText = "gap:6px;overflow-x:auto;padding:4px 10px 6px;background:#fffbe9;-webkit-overflow-scrolling:touch;";
  guide.parentNode.insertBefore(prow, row.nextSibling);
  var putRoom401 = null; /* cid | null=まとめて */
  var MIZU_HOME = { wc: ["toilet"], tearai: ["toilet", "wash"], bath: ["bath"], senmen: ["wash"], senpan: ["wash"], kitchen: ["kitchen"] };
  function roomKind401(name) {
    var n = name || "";
    if (/トイレ|便所|WC/.test(n)) return "toilet";
    if (/浴|バス/.test(n)) return "bath";
    if (/洗面|脱衣|サニタリー|ランドリー/.test(n)) return "wash";
    if (/キッチン|台所/.test(n)) return "kitchen";
    if (/玄関/.test(n)) return "genkan";
    return "other";
  }
  function roomDone401(room) {
    try {
      var hit = function (o) { if (!o || o.x == null) return false; var r = roomAt(o.x, o.y); return !!r && r.cid === room.cid; };
      return (S.tenken || []).some(hit) || (S.lights || []).some(hit);
    } catch (e) { return false; }
  }
  function renderPutRooms401() {
    var R; try { R = roomsCalc(); } catch (e) { return; }
    if (putRoom401 != null && !(R.rooms || []).some(function (r) { return r.cid === putRoom401; })) putRoom401 = null;
    prow.innerHTML = "";
    var mk = function (val, label, on) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chipbtn" + (on ? " on" : "");
      b.setAttribute("data-room401", val);
      b.style.cssText = "flex:0 0 auto;padding:6px 10px;font-size:13px;";
      b.textContent = label;
      prow.appendChild(b);
    };
    mk("", "まとめて", putRoom401 == null);
    (R.rooms || []).forEach(function (r) {
      var nm = "";
      try { nm = (typeof roomNm === "function" && roomNm(r)) || (typeof roomDispNm366 === "function" && roomDispNm366(r)) || r.label || ""; } catch (e) { nm = r.label || ""; }
      mk(String(r.cid), nm + (roomDone401(r) ? " ✓" : ""), putRoom401 === r.cid);
    });
  }
  prow.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-room401]") : null;
    if (!b) return;
    var v = b.getAttribute("data-room401");
    putRoom401 = (v === "" || v == null) ? null : +v;
    renderPutRooms401();
    applyPutFilter401();
  });
  var mizuLeafHidden401 = false;
  function applyPutFilter401() {
    var sel = null;
    if (putRoom401 != null && stepNow() === "put") {
      try { var R = roomsCalc(); sel = (R.rooms || []).find(function (r) { return r.cid === putRoom401; }) || null; } catch (e) { sel = null; }
    }
    var kind = null, nm = "";
    if (sel) { try { nm = (typeof roomNm === "function" && roomNm(sel)) || ""; } catch (e) {} kind = roomKind401(nm); }
    /* 水まわいの葉を出すかどうかは、今出ているチップではなく対応表で決める
       （チップは開いている葉の分しか描かれていないため） */
    var anyMizu = !kind || Object.keys(MIZU_HOME).some(function (tk) { return MIZU_HOME[tk].indexOf(kind) >= 0; });
    document.querySelectorAll("#toolCh2 [data-tk], #toolCh3 [data-tk]").forEach(function (b) {
      var tk = b.getAttribute("data-tk"), show = true;
      if (kind) {
        if (MIZU_HOME[tk]) show = MIZU_HOME[tk].indexOf(kind) >= 0;
        else if (tk === "geta") show = (kind === "genkan");
      }
      b.style.display = show ? "" : "none";
    });
    var leaf = document.querySelector('#grpSub [data-tt="mizu"]');
    if (leaf) {
      if (kind && !anyMizu) { leaf.style.display = "none"; mizuLeafHidden401 = true; }
      else if (mizuLeafHidden401) { leaf.style.display = ""; mizuLeafHidden401 = false; }
    }
  }
  if (typeof drawToolsUI === "function") {
    var __drawToolsUI401 = drawToolsUI;
    drawToolsUI = function () { var r = __drawToolsUI401.apply(this, arguments); try { applyPutFilter401(); } catch (e) {} return r; };
  }

  /* ---------- 表示の同期（250ms） ---------- */
  var lastSig401 = "";
  function sync401() {
    var st = stepNow(), on = onPlan();
    /* 床の作り直し（2026-11-24）：部屋バーが開いている間はこの行を隠す。
       行は図面の上に浮いており、バーが開くと図面が縮んで上の段の部屋
       （UB 等）が行の下に入り、その部屋のタップがボタンに当たって
       バーが閉じてしまう（実測：elementFromPoint が allFlBtn401）。
       バーを閉じれば行は戻る（sync401 が 250ms ごとに追随）。 */
    var rb401 = document.getElementById("roomBar176");
    var showRow = on && st === "floor" && sheet.hidden && !(rb401 && !rb401.hidden);
    row.hidden = !showRow;
    if (on && st === "floor" && !sheet.hidden) {
      var fp = document.getElementById("floorPanel");
      if (fp && (fp.hidden || fp.style.display === "none")) { fp.hidden = false; fp.style.display = "flex"; } /* floorPanelSync に隠されてもシート内では見せる */
    }
    if (!on || st !== "floor") { if (!sheet.hidden) closeSheet401(); }
    var showProw = on && st === "put";
    prow.hidden = !showProw;
    prow.style.display = showProw ? "flex" : "none";
    var sig = "";
    try {
      var R = roomsCalc();
      sig = R.k + "|" + (S.tenken || []).length + "|" + (S.lights || []).length + "|" + JSON.stringify(S.roomNames || []) + "|" + putRoom401 + "|" + st;
    } catch (e) {}
    if (sig && sig !== lastSig401) {
      lastSig401 = sig;
      if (showProw) { renderPutRooms401(); applyPutFilter401(); }
    }
  }
  setInterval(sync401, 250);
  sync401();
})();
