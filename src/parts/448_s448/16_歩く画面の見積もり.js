  /* ---------- CAD-919（2026-12-05 Claude/Opus）：歩く画面の［見積もり］ ----------
     翔伍 12/05：「入口へ戻るをなくして見積もりに。ここでも置いたら見積もりがどう変わったか分かりやすく」。
     ・家が変わる（置く・消す・仕上げを変える）たびに、見積の合計（税込）を前とくらべ、変わった時だけ
       画面に「見積 ＋12,300円（いちばん変わった行の名前）」を少し出す。
     ・［見積もり］のボタンの下に、立体を開いてから（または前に見積を開いてから）の増減を小さく出す。
     ・ボタンで見積の画面（EST721）を開く。とじると、この歩く画面に戻る。見積の画面にも「前に見た時から」の増減が出る。
     ・計算は calc() をそのまま使う（数えるだけ。保存も見積の中身も変えない）。続けて変わった時は 0.6 秒待って1回だけ数える。 */
  var E919 = { cur: null, base: null, tm: 0 };
  function est919Snap(){
    if (typeof calc !== "function") return null; var C = calc(); if (!C || typeof C.mitsu !== "number" || !isFinite(C.mitsu)) return null;
    var by = Object.create(null); (C.rows || []).forEach(function(r){ if (!r || r.grp || !r.cost || !r.name) return; var k = String(r.name); by[k] = (by[k] || 0) + r.cost * (r.mk || 1); });
    var m = Math.round(C.mitsu); return { tot: m + Math.round(m * .1), by: by };
  }
  function est919Yen(v){ return (v >= 0 ? "＋" : "−") + Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "円"; }
  function est919Btn(){
    if (!V || !V.bHome) return; var b = V.bHome, d = (E919.cur && E919.base) ? E919.cur.tot - E919.base.tot : 0;
    b.textContent = ""; b.appendChild(el("span", "font-size:14px;font-weight:700", "見積もり"));
    if (Math.abs(d) >= 1) b.appendChild(el("span", "font-size:11.5px;font-weight:800;color:" + (d > 0 ? "#B45309" : "#047857") + "!important", est919Yen(d)));
    try { rowFit(); } catch(e){}   /* CAD-1091：金額で幅が変わるので、列を詰め直す（最後のボタンが隠れないように） */
  }
  function est919Check(){
    E919.tm = 0; if (!V || !V.open) return; var n = null;
    try { n = est919Snap(); } catch(e){ warn("見積を数えられませんでした", e); }
    if (!n) return;
    var o = E919.cur; E919.cur = n; if (!E919.base) E919.base = n;
    if (o && Math.abs(n.tot - o.tot) >= 1){
      var best = null, bd = 0; Object.keys(n.by).concat(Object.keys(o.by)).forEach(function(k){ var dd = (n.by[k] || 0) - (o.by[k] || 0); if (Math.abs(dd) > Math.abs(bd) + .5){ bd = dd; best = k; } });
      say("見積 " + est919Yen(n.tot - o.tot) + "（税込）" + (best ? "\n" + (o.by[best] == null ? "足した：" : n.by[best] == null ? "なくなった：" : "") + best.slice(0, 28) : ""), 3500);
      try { V.bHome.animate([{ boxShadow: "0 0 0 3px " + (n.tot > o.tot ? "#F59E0B" : "#10B981") }, { boxShadow: "0 0 0 0 transparent" }], { duration: 1400 }); } catch(e){}
    }
    est919Btn();
  }
  function est919Soon(){ if (!V || !V.open) return; clearTimeout(E919.tm); E919.tm = setTimeout(est919Check, 600); }
  function est919Open(){
    if (!window.EST721 || typeof window.EST721.open !== "function"){ say("見積の画面を開けませんでした", 2500); return; }
    try { var n = est919Snap(); if (n){ E919.cur = n; } } catch(e){}
    E919.base = E919.cur; est919Btn();   /* 見積を見たので、ボタンの増減は 0 から数え直す */
    try { window.EST721.open(); } catch(e){ warn("見積の画面を開けませんでした", e); }
  }
  function afterModel(){ est919Soon(); if (SQ) try { sqSync(); } catch(e){ warn("引っ張って決める道具の取り直しで、うまくいきませんでした", e); } try { selSync910(); } catch(e){ warn("触った物の枠の取り直しで、うまくいきませんでした", e); }   /* 家が変わった後：足あと・扉・小さい図面を作り直す */
    NODES = MODEL ? MODEL.nodes : []; DOORS = []; hereNode = -1;
    try { outBuild(); } catch(e){ warn("外まわりを作れませんでした", e); }
    try { kanBuild1140(); } catch(e){ warn("間接照明を作れませんでした", e); }   /* CAD-1141 */
    Object.keys(UNITS).forEach(function(k){ var o = UNITS[k].obj; if (o && o.userData.door) DOORS.push(o.userData.door); });
    if (VIEW === "top"){ if (MODEL) topFit(); ceilShow(false); }
    if (!MODEL){ footBuild(); mapDraw(); joyShow(); }
    if (KTD980) try { kt980(); } catch(e){ warn("工程の見せ方を直せませんでした", e); }   /* CAD-980 */
  }
  function afterSync(){ if (fp && MODEL) stairKeep(fp.x / K, fp.z / K); var here = (fp && MODEL && fpPid === MODEL.pid) ? roomOfFp() : null; if (here) fpRoom = here; else if (!ONST && !keepSpot1066() && !keepOut1091()) stand(fpRoom); labels(); arrive(-1); }
  function keepOut1091(){ return !!(SOTO.out && fp && MODEL && !(MODEL.fi > 0) && fpPid === MODEL.pid && sotoOutAt(fp.x / K, fp.z / K)); }   /* CAD-1091：外に立っている間は、家を受け取っても、その場のまま（部屋の中へ戻さない） */
  function keepSpot1066(){   /* CAD-1066：部屋の札の外（廊下・出入口）でも、同じ家の中で物に埋まっていなければ、その場に立ったまま（家を受け取るたびに、部屋のいちばん見渡せる所＝キッチンの壁ぎわへ戻されていた） */
    if (!fp || !MODEL || fpPid !== MODEL.pid) return false;
    var x = fp.x / K, y = fp.z / K, b = MODEL.box;
    if (!b || !isFinite(x) || !isFinite(y) || !(x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) return false;
    return !(MODEL.blocks || []).some(function(q){ return x > q[0] && x < q[2] && y > q[1] && y < q[3]; });
  }
  var WHY = { "no-mado": "準備ができていません（窓口がありません）。", "no-nafuda": "準備ができていません（名札がありません）。", "no-data": "家のデータがまだありません。" };
  function open(opt){
    opt = opt || {};
    if (!sw()) return Promise.resolve({ ok: false, why: "switch-off" });
    var v = frame(); v.box.style.display = "flex"; v.open = true; say("立体を用意しています…"); E919.cur = E919.base = null;
    try { CTL = window.WALK2.get("ctl") === "foot" ? "foot" : "stick"; SHOWR = window.WALK2.get("jr") !== 0; SHOWF = window.WALK2.get("ft") === 1;   /* CAD-867（翔伍 12/1）：基本はコントローラーで歩く・足あとは消す。自分で切り替えた時だけ、その設定 */ } catch(e){}
    return loadThree().then(function(ok){
      if (!v.open) return { ok: false, why: "closed" };
      if (!ok){ say("この端末では立体を出せませんでした。とじて、今までの画面を使ってください。"); return { ok: false, why: "no-three" }; }
      try {
        setup(); VIEW = "eye"; POSE = null; TW = null; resize(); lensSync();
        try { if (innerHeight > innerWidth && !sessionStorage.getItem("land817")){ sessionStorage.setItem("land817", "1"); setTimeout(function(){ say("スマホを横にすると、もっと広く見えます"); }, 2500); } } catch(eL){}
        var r = sync();
        if (!r.ok){ say(WHY[r.why] || "家のデータを読めませんでした。"); return r; }
        if (r.empty){ fp = null; chips(); labels(); mapDraw(); say("まだ外枠がありません。①描く で外枠をなぞってください。"); R.render(scene, cam); return r; }
        say(""); ceilShow(true);
        if (opt.room){ fpRoom = opt.room; stand(fpRoom); }
        else if (!fp || fpPid !== MODEL.pid || !roomOfFp()){ if (!posLoad()){ var en = MODEL.entry; stand(en ? en.room : fpRoom); if (en && fp){ fp.x = en.x * K; fp.z = en.y * K; fp.yaw = lookYaw(en.x, en.y, en.yaw); fp.p = -.08; fp.fov = fovFor(roomById(en.room)); } } }
        else fpRoom = roomOfFp();
        if (!BENCH && fp){
          var man = null; try { man = window.WALK2.get("q"); } catch(e){}
          bench();
          if (man === "hq" || man === "lt"){ QUAL = man; QAUTO = false; } else if (BENCH.hq > SLOW){ QUAL = "lt"; QAUTO = true; } else { QUAL = "hq"; QAUTO = false; }
          applyQual();
        }
        labels(); arrive(-1); renderNow();
        if (opt.step) step980(opt.step);   /* CAD-980：家の骨組みの［中を歩く］から＝骨組みまでで開く */
        watchSay("open");
        if (!hinted){ hinted = true; say((QAUTO ? "この端末では画質を「軽い」にしました（設定で戻せます）。" : "") + (CTL === "stick" ? (SHOWR ? "左の丸で歩き、右の丸で見回せます。" : "左の丸で歩けます。なぞると見回せます。") : "床の足あとをタップすると、そこへ歩きます。なぞると見回せます。"), 5200); }
        return { ok: true, built: r.built, kept: r.kept, removed: r.removed, ms: r.ms, warn: r.warn };
      } catch(e){ warn("開けませんでした", e); say("立体を出せませんでした。とじて、今までの画面を使ってください。"); return { ok: false, why: "error", msg: String((e && e.message) || e) }; }
    });
  }
  function close(){
    if (!V) return;
    if (STEP980 < 8){ STEP980 = 8; try { roof980(8); kt980(); ktBar980(); roofOvl980(); } catch(e){} }   /* CAD-980：次に開く時は、いつもの立体（クロス）から */
    posSave(true); V.open = false; V.box.style.display = "none"; V.sheet.style.display = "none";
    sqEnd("close"); touchEnd("close"); try { sotoEnd("close"); } catch(e){} watchSay("close");
    if (raf){ cancelAnimationFrame(raf); raf = 0; } if (LOOP){ cancelAnimationFrame(LOOP); LOOP = 0; }
    need = false; isMoving = false; LOOPACT = false; NPTR = 0; TW = null; ONST = null; ringHide();
    if (POSE){ var dn = POSE.done; POSE = null; if (dn) try { dn(); } catch(e){} }
    if (VIEW !== "eye"){ VIEW = "eye"; ceilShow(true); }
    [JL, JR].forEach(function(j){ if (j){ j.id = null; j.x = j.y = 0; } });
    clearTimeout(tmPos);
  }
  function boxOf(key, mk){   /* 検査用：部品の外形（mm）と三角の数。mk を渡すと、その材料の面だけ */
    var c = UNITS[key]; if (!c || !c.obj || !T) return null;
    c.obj.updateMatrixWorld(true);
    var b = new T.Box3(), n = 0, v = new T.Vector3(), names = {};
    c.obj.traverse(function(o){
      var g = o.geometry, pa = g && g.attributes && g.attributes.position; if (!pa) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material], gs = (Array.isArray(o.material) && g.groups && g.groups.length) ? g.groups : [{ start: 0, count: pa.count, materialIndex: 0 }];
      gs.forEach(function(q){
        var nm = (ms[q.materialIndex] && ms[q.materialIndex].name) || ""; names[nm] = 1;
        if (mk ? nm !== mk : nm === "pool") return;   /* CAD-1023（翔伍 12/08 動画「違う何かが反応してる」）：照明の床の光の輪は外形に入れない（入れると照明の枠が部屋いっぱいになり、動かす道具も部屋の大きさの物として動かせなかった） */
        for (var i = q.start; i < q.start + q.count; i++){ v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); b.expandByPoint(v); }
        n += q.count / 3;
      });
    });
    if (!n) return null;
    var r = function(q){ return Math.round(q / K * 10) / 10; };
    return { x0: r(b.min.x), x1: r(b.max.x), y0: r(b.min.z), y1: r(b.max.z), z0: r(b.min.y), z1: r(b.max.y), tris: Math.round(n), mats: Object.keys(names).sort() };
  }
  function stats(){
    var meshes = 0, tris = 0; Object.keys(UNITS).forEach(function(k){ var o = UNITS[k].obj; if (o){ meshes++; tris += o.userData.tris || 0; } });
    return { open: !!(V && V.open), units: Object.keys(UNITS).length, meshes: meshes, tris: tris, rev: last.rev, built: last.built, kept: last.kept, removed: last.removed, ms: last.ms, renderMs: last.renderMs, fps: last.fps, room: fpRoom, calls: R ? R.info.render.calls : 0, qual: QUAL, auto: QAUTO, bench: BENCH, view: VIEW, ctl: CTL, node: hereNode, nodes: NODES.length, doors: DOORS.length, feet: !!footObj };
  }
  /* 画面の点（−1〜1）で触った面を返す。段階6（触って候補）の土台 */
  function pick(nx, ny){
    if (!R || !fp || !root) return null;
    place(); cam.updateMatrixWorld(true);
    var rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(nx, ny), cam);
    var hits = rc.intersectObjects(root.children, true);
    for (var i = 0; i < hits.length; i++){
      var h = hits[i], tg = (h.object.userData.tags || [])[h.faceIndex] || null, o = h.object;
      if (!tg || tg.k === "ghost" || tg.k === "gone") continue;
      while (o.parent && o.parent !== root) o = o.parent;
      return { unit: o.name || "", tag: tg, at: [Math.round(h.point.x / K), Math.round(h.point.z / K), Math.round(h.point.y / K)], dist: Math.round(h.distance / K) };
    }
    return null;
  }
  /* 形の自己点検（three.js なしで動く） */
  function plan(){
    var m = mado(); if (!m) return { ok: false, why: "no-mado" };
    var rd = m.read(); if (!rd || !rd.ok) return { ok: false, why: (rd && rd.why) || "read" };
    if (rd.empty) return { ok: true, empty: true, rooms: [], units: [], warn: [], note: [] };
    var M = model(rd);
    return { ok: true, rev: M.rev, mode: M.mode, ch: M.ch, n: M.n, rooms: M.rooms.map(function(r){ return { id: r.id, name: r.name, fk: r.fk, ch: r.ch, area: Math.round(r.area / 1e4) / 100 }; }), units: M.units.map(function(u){ return { key: u.key, kind: u.kind, sig: u.sig }; }), warn: M.warn, note: M.note, nodes: M.nodes, doors: M.doors, col: M.col, entry: M.entry, outline: Math.round(Math.abs(polyArea(rd.outline)) / 1e4) / 100 };
  }
  function check(){
    var p = plan(); if (!p.ok) return p; if (p.empty) return { ok: true, empty: true, issues: [] };
    var issues = p.warn.slice(), fa = 0;
    p.rooms.forEach(function(r){ fa += r.area; });
    if (p.rooms.length && Math.abs(fa - p.outline) > p.outline * .01 + .05) issues.push("床の合計が外枠と合わない：" + fa.toFixed(2) + "㎡／" + p.outline.toFixed(2) + "㎡");
    p.units.forEach(function(u){ if (/NaN|Infinity/.test(u.sig)) issues.push("数字でない値：" + u.key); });
    return { ok: issues.length === 0, issues: issues, notes: p.note, n: { rooms: p.rooms.length, walls: p.n.walls, ghosts: p.n.ghosts, ops: p.n.ops, things: p.n.things, units: p.units.length, doors: p.n.doors, nodes: p.nodes.length }, floor: Math.round(fa * 100) / 100, outline: p.outline };
  }

