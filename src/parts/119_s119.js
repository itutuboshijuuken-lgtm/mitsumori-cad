
/* ================= CAD-220：③室内図に壁付け物を全件追加 =================
   本人の決定（2026-11-12）で承認された壁付け物を、CAD-219 の枝の器
   （PLACE219／BR219。定義表への項目追加は 219 ブロック側で実施済み）に足す。
   ・新しい物は FK／FKDEF／FKPRE／AREA／FKCOL へ定義を足し、見積は fxRows の後段で拾う。
   ・下地が要る物（紙巻器・タオル掛け・姿見・壁掛けテレビ・可動棚・ハンガーパイプ・
     コート掛け）は、見積の行に「下地込み」と明記し、単価も下地込みの材工にする
     （下地補強を別に足し忘れる形にしない。本人の指示 2026-11-12）。
   ・可動棚は「レールの長さ（m）＋棚板の数（枚）」で拾う（本人の決定 2026-11-13）。
     棚板の数は、置いた後の操作盤（fxBar）のボタンで変える。
   ・カーテンレールのダブルと、室内物干しの壁付け型は、詳細種類として置いた後に
     操作盤で切り替える（ニッチの下面と同じ作法）。見積では種類ごとに分けて拾う。
   ・ダクトレールは「レール（m）＋器具（個数）」で拾う（監査メモ 2026-11-12 の形）。
     スポットライト・ペンダントライトはレール用の器具として別に数える。
   ・単価は全て価格キー（利用者が単価画面で変えられる）。数字は仮単価で、
     画面では従来通り「仮」の扱いになる。 */
(function(){
  "use strict";
  /* ---------- 定義の追加 ---------- */
  var ADD220 = {
    paper: ["紙巻器", "pt"], towel: ["タオル掛け", "seg"], mirror: ["姿見", "area"],
    tvwall: ["壁掛けテレビ", "pt"], aircon: ["エアコン（室内機）", "pt"], picrail: ["ピクチャーレール", "seg"],   /* CAD-760：エアコン本体を置ける物に */
    roll: ["ロールスクリーン", "seg"], blind: ["ブラインド", "seg"],
    duct: ["ダクトレール", "seg"], spot: ["スポットライト", "pt"], pendant: ["ペンダントライト", "pt"],
    tv: ["テレビ端子", "pt"], lan: ["LAN端子", "pt"], usb: ["USBコンセント", "pt"],
    sensor: ["人感センサー", "pt"], dimmer: ["調光スイッチ", "pt"],
    eco: ["エコカラット", "area"], shelf: ["可動棚", "seg"], pipe: ["ハンガーパイプ", "seg"],
    coat: ["コート掛け", "pt"], doorphone: ["テレビドアホン", "pt"], panel: ["分電盤", "pt"]
  };
  Object.keys(ADD220).forEach(function(k){ FK[k] = ADD220[k]; });
  var DEF220 = {
    towel: {len: 600, z: 1200}, mirror: {len: 450, z: 200, hgt: 1300},
    picrail: {len: 1820, z: 2000}, roll: {len: 1820, z: 2000}, blind: {len: 1820, z: 2000},
    duct: {len: 1820, z: 2300}, eco: {len: 1820, z: 0, hgt: 2100},
    shelf: {len: 910, z: 900}, pipe: {len: 910, z: 1800}
  };
  Object.keys(DEF220).forEach(function(k){ FKDEF[k] = DEF220[k]; });
  FKPRE.mirror = {w: [300, 450, 600], h: [900, 1200, 1300, 1500]};
  FKPRE.eco = {w: [910, 1820, 2730], h: [900, 1200, 2100]};
  ["mirror", "eco"].forEach(function(k){ if (AREA.indexOf(k) < 0) AREA.push(k); });
  /* CAD-1132（翔伍 12/15「キッチンパネル貼るとかも今できる？できないならしないと」）：キッチンパネル＝壁の一部分に貼る物 */
  FK.kpanel = ["キッチンパネル", "area"]; FKDEF.kpanel = {len: 2550, z: 850, hgt: 1550}; FKPRE.kpanel = {w: [1820, 2550, 2730], h: [900, 1450, 1550]}; if (AREA.indexOf("kpanel") < 0) AREA.push("kpanel"); FKCOL.kpanel = "#6B7F8C";
  var COL220 = {aircon: "#3E5A73", paper: "#4A6B8A", towel: "#3E6B7A", mirror: "#5B7A8C", tvwall: "#1F2833", picrail: "#8A6A12",
    roll: "#6E5A8C", blind: "#5A6E8C", duct: "#B07A12", spot: "#C2571A", pendant: "#A85B12",
    tv: "#2A5A8C", lan: "#2A7A5B", usb: "#7A5B2A", sensor: "#8C2A5B", dimmer: "#5B2A8C",
    eco: "#4A7A6B", shelf: "#7A5226", pipe: "#3E4A57", coat: "#6B4A2A", doorphone: "#2A4A6B", panel: "#8C2A2A"};
  Object.keys(COL220).forEach(function(k){ FKCOL[k] = COL220[k]; });

  /* ---------- 単価（仮単価。単価画面で利用者が変えられる） ---------- */
  WORK.push(
    ["fxPaper", "紙巻器（下地・材工）", "円/か所", 0, 8000],
    ["fxTowel", "タオル掛け（下地・材工）", "円/か所", 0, 8000],
    ["fxMirror", "姿見（下地・材工）", "円/か所", 0, 25000],
    ["fxMirrorWork", "鏡 取付（下地込み・商品を選んだ時）", "円/か所", 0, 8000],   /* CAD-1147 仮 */
    ["fxAccWork", "紙巻器・タオル掛け 取付（下地込み・商品を選んだ時）", "円/か所", 0, 4000],   /* CAD-1147 仮 */
    ["fxHangerWork", "室内物干し 取付（下地込み・商品を選んだ時）", "円/か所", 0, 6000],   /* CAD-1149 仮 */
    ["fxRailKitWork", "手すり 取付（棒と受け金物を組む・下地込み）", "円/m", 0, 3500],   /* CAD-1149 仮 */
    ["fxTvWall", "壁掛けテレビ 金具・取付（下地込み・材工）", "円/か所", 0, 35000],
    ["fxPicRail", "ピクチャーレール（材工）", "円/m", 0, 6000],
    ["fxRoll", "ロールスクリーン（材工）", "円/m", 0, 12000],
    ["fxBlind", "ブラインド（材工）", "円/m", 0, 10000],
    ["fxDuct", "ダクトレール（材工）", "円/m", 0, 8000],
    ["fxSpot", "スポットライト（レール用・器具と取付）", "円/か所", 0, 12000],
    ["fxPendant", "ペンダントライト（レール用・器具と取付）", "円/か所", 0, 15000],
    ["fxTv", "テレビ端子（材工）", "円/か所", 0, 8000],
    ["fxLan", "LAN端子（材工）", "円/か所", 0, 8000],
    ["fxUsb", "USBコンセント（材工）", "円/か所", 0, 9000],
    ["fxSensor", "人感センサースイッチ（材工）", "円/か所", 0, 12000],
    ["fxDimmer", "調光スイッチ（材工）", "円/か所", 0, 12000],
    ["fxEco", "エコカラット（材工）", "円/㎡", 0, 18000],
    ["fxShelfRail", "可動棚 レール・棚受（下地・材工）", "円/m", 0, 8000],
    ["fxShelfBoard", "可動棚 棚板（材工）", "円/枚", 0, 6000],
    ["fxPipe", "ハンガーパイプ（下地・材工）", "円/m", 0, 6000],
    ["fxCoat", "コート掛け（下地・材工）", "円/か所", 0, 10000],
    ["fxDoorPhone", "テレビドアホン（材工）", "円/か所", 0, 45000],
    ["fxDoorPhoneWork", "テレビドアホン 取付（機種を選んだ時・配線つなぎ込み）", "円/か所", 0, 12000],   /* CAD-1144 仮 */
    ["eAirconWork", "エアコン 標準取付工事（機種を選んだ時）", "円/台", 0, 18000],   /* CAD-1144 仮 */
    ["fxPanel", "分電盤（材工）", "円/か所", 0, 60000],
    ["fxRodD", "カーテンレール ダブル（材工）", "円/m", 0, 5000],
    ["fxHangerW", "室内物干し 壁付け型（材工）", "円/か所", 0, 15000]
  );

  /* ---------- 見積：fxRows の後段 ---------- */
  var fxRows220base = fxRows;
  fxRows = function(work, sheet){
    /* 詳細種類の振り分け：ダブルのカーテンレールと壁付けの室内物干しは、
       本体の拾い（シングル／天井付けの単価）から外し、後段で種類別に拾う。
       計算の間だけ種類の印を変え、終わったら必ず元に戻す。 */
    var sw = [];
    (S.fx || []).forEach(function(f){
      if (/^(rod|rail|mirror|paper|towel|hanger)$/.test(f.k) && f.cat705 && +f.cat705.teika > 0){   /* CAD-1149：室内物干しも */   /* CAD-1147：鏡・紙巻器・タオル掛けも */ f.__k220 = f.k; f.k = f.k + "C1146"; sw.push(f); }   /* CAD-1146：商品を選んだカーテンレール・手すりは、後で商品＋取付で拾う */
      else if (f.k === "rod" && f.rd === "d"){ f.__k220 = f.k; f.k = "rodD220"; sw.push(f); }
      else if (f.k === "hanger" && f.hk === "wall"){ f.__k220 = f.k; f.k = "hangerw220"; sw.push(f); }
    });
    try { fxRows220base(work, sheet); }
    finally { sw.forEach(function(f){ f.k = f.__k220; delete f.__k220; }); }
    var F = S.fx || [];
    var cnt = function(k){ return F.filter(function(f){ return f.k === k; }).length; };
    var sumL = function(k){ return F.filter(function(f){ return f.k === k; }).reduce(function(a, f){ return a + (typeof fxLen1065 === "function" ? fxLen1065(f) : f.len); }, 0) / 1000; };   /* CAD-1065 */
    var area = function(k){ return F.filter(function(f){ return f.k === k; }).reduce(function(a, f){ return a + f.len * f.hgt / 1e6; }, 0); };
    if (cnt("paper")) work("fxPaper", "紙巻器（下地込み）", cnt("paper"), "か所");
    if (cnt("towel")) work("fxTowel", "タオル掛け（下地込み）", cnt("towel"), "か所", F.filter(function(f){ return f.k === "towel"; }).map(function(f){ return "長さ" + fmt(f.len); }).join("、"));
    if (cnt("mirror")) work("fxMirror", "姿見（下地込み）", cnt("mirror"), "か所", F.filter(function(f){ return f.k === "mirror"; }).map(function(f){ return fmt(f.len) + "×" + fmt(f.hgt); }).join("、"));
    if (cnt("tvwall")) work("fxTvWall", "壁掛けテレビ（金具・下地込み）", cnt("tvwall"), "か所");
    /* CAD-1144：機種を選んだエアコン・テレビドアホンは、商品（カタログ・ネット価格は掛率なし）＋取付工事。選んでいない物は今まで通り単価表の材工 */
    var cat44 = function(k){ return F.filter(function(f){ return f.k === k && f.cat705 && +f.cat705.teika > 0; }); };
    var push44 = function(f, nm, note){ try { if (typeof tkRowObj379 === "function" && HB.__rows1074 && typeof cat705Tk === "function"){ var r = tkRowObj379(nm + " " + f.cat705.label + (note || ""), Object.assign({}, cat705Tk(f), { grp: f.cat705.grp }), 1); HB.__rows1074.push(r); return true; } } catch(e){} return false; };
    if (cnt("aircon")){ const exA = (S.extras || []).filter(function(e){ return e && e.k === "aircon"; }).reduce(function(a, e){ return a + Math.max(1, Math.round(+e.n || 1)); }, 0), CA = cat44("aircon"), nP = cnt("aircon") - CA.length, nA = Math.max(0, nP - exA);   /* CAD-760：設備で数えた台数と二重にしない */
      var okA = CA.filter(function(f){ return push44(f, "エアコン", exA > nP ? "（⚠ 設備の欄でもエアコンを数えています。二重なら設備の方を消してください）" : ""); }).length;
      if (okA) work("eAirconWork", "エアコン 標準取付工事（機種を選んだ分）", okA, "台");
      if (nA > 0) work("eAircon", "エアコン本体（標準取付込み）", nA, "台", "図面に置いた " + cnt("aircon") + " 台" + (CA.length ? "（機種を選んだ " + CA.length + " 台は別の行）" : "") + (exA ? "（設備で数えた " + exA + " 台を引いた分）" : "") + " × " + fmt(workP("eAircon").p) + "円"); }
    if (sumL("picrail")) work("fxPicRail", "ピクチャーレール", sumL("picrail"), "m");
    if (sumL("roll")) work("fxRoll", "ロールスクリーン", sumL("roll"), "m");
    if (sumL("blind")) work("fxBlind", "ブラインド", sumL("blind"), "m");
    if (sumL("duct")) work("fxDuct", "ダクトレール", sumL("duct"), "m");
    if (cnt("spot")) work("fxSpot", "スポットライト（レール用）", cnt("spot"), "か所");
    if (cnt("pendant")) work("fxPendant", "ペンダントライト（レール用）", cnt("pendant"), "か所");
    if (cnt("tv")) work("fxTv", "テレビ端子", cnt("tv"), "か所");
    if (cnt("lan")) work("fxLan", "LAN端子", cnt("lan"), "か所");
    if (cnt("usb")){ var knusb = window.el1109k ? el1109k("fxUsb", "USBコンセント") : ["fxUsb", "USBコンセント"]; work(knusb[0], knusb[1], cnt("usb"), "か所"); }
    if (cnt("sensor")){ var knsensor = window.el1109k ? el1109k("fxSensor", "人感センサースイッチ") : ["fxSensor", "人感センサースイッチ"]; work(knsensor[0], knsensor[1], cnt("sensor"), "か所"); }
    if (cnt("dimmer")){ var kndimmer = window.el1109k ? el1109k("fxDimmer", "調光スイッチ") : ["fxDimmer", "調光スイッチ"]; work(kndimmer[0], kndimmer[1], cnt("dimmer"), "か所"); }
    if (area("eco")) work("fxEco", "エコカラット", area("eco"), "㎡");
    if (cnt("shelf")){
      var boards = F.filter(function(f){ return f.k === "shelf"; }).reduce(function(a, f){ return a + (f.n || 3); }, 0);
      work("fxShelfRail", "可動棚 レール・棚受（下地込み）", sumL("shelf"), "m");
      work("fxShelfBoard", "可動棚 棚板", boards, "枚", "レール " + fmt(sumL("shelf"), 1) + "m・棚板 " + boards + "枚");
    }
    if (sumL("pipe")) work("fxPipe", "ハンガーパイプ（下地込み）", sumL("pipe"), "m");
    if (cnt("coat")) work("fxCoat", "コート掛け（下地込み）", cnt("coat"), "か所");
    if (cnt("doorphone")){ var CD = cat44("doorphone"), okD = CD.filter(function(f){ return push44(f, "テレビドアホン"); }).length, nD = cnt("doorphone") - okD;   /* CAD-1144 */
      if (okD) work("fxDoorPhoneWork", "テレビドアホン 取付（機種を選んだ分）", okD, "か所");
      if (nD > 0) work("fxDoorPhone", "テレビドアホン", nD, "か所"); }
    if (cnt("panel")) work("fxPanel", "分電盤", cnt("panel"), "か所");
    [["rod", "カーテンレール", "fxRodWork", "カーテンレール 取付（商品を選んだ分）"], ["rail", "手すり", "fxRailWork", "手すり 取付・下地（商品を選んだ分）"], ["mirror", "鏡", "fxMirrorWork", "鏡 取付・下地（商品を選んだ分）"], ["paper", "紙巻器", "fxAccWork", "紙巻器 取付・下地（商品を選んだ分）"], ["towel", "タオル掛け", "fxAccWork", "タオル掛け 取付・下地（商品を選んだ分）"], ["hanger", "室内物干し", "fxHangerWork", "室内物干し 取付・下地（商品を選んだ分）"]].forEach(function(q){   /* CAD-1146・1147 */
      var C = F.filter(function(f){ return f.k === q[0] && f.cat705 && +f.cat705.teika > 0; }); if (!C.length) return;
      if (q[0] === "rail"){ var KT = C.filter(function(f){ return f.cat705.sel && f.cat705.sel.kitser1148; }); C = C.filter(function(f){ return KT.indexOf(f) < 0; });   /* CAD-1149：棒と受け金物で組んだ長い手すり */
        var okK = KT.filter(function(f){ return push44(f, "手すり", "（" + fmt(f.len) + "mm・" + (f.cat705.hinban || "部材の組み合わせ") + "）"); });
        if (okK.length) work("fxRailKitWork", "手すり 取付・下地（部材から組んだ分）", okK.reduce(function(a, f){ return a + f.len; }, 0) / 1000, "m"); if (!C.length) return; }
      var ok = C.filter(function(f){ return push44(f, q[1], f.len && /^(rod|rail)$/.test(q[0]) ? "（" + fmt(f.len) + "mm の所）" : ""); }).length; if (ok) work(q[2], q[3], ok, /^(rod|rail)$/.test(q[0]) ? "本" : "か所"); });
    var rdD = F.filter(function(f){ return f.k === "rod" && f.rd === "d" && !(f.cat705 && +f.cat705.teika > 0); });
    if (rdD.length) work("fxRodD", "カーテンレール（ダブル）", rdD.reduce(function(a, f){ return a + f.len; }, 0) / 1000, "m");
    var hgW = F.filter(function(f){ return f.k === "hanger" && f.hk === "wall" && !(f.cat705 && +f.cat705.teika > 0); });
    if (hgW.length) work("fxHangerW", "室内物干し（壁付け）", hgW.length, "か所");
  };

  /* ---------- 操作盤（fxBar）への詳細種類ボタンの追加 ---------- */
  var drawFxBar220base = drawFxBar;
  drawFxBar = function(){
    drawFxBar220base();
    try {
      var bar = document.getElementById("fxBar"); if (!bar || bar.hidden) return;
      var f = (typeof sel !== "undefined" && sel && sel.t === "fx" && S.fx) ? S.fx[sel.i] : null; if (!f) return;
      if (!(f.k === "shelf" || f.k === "rod" || f.k === "hanger")) return;
      if (bar.querySelector("[data-x220]")) return;
      var host = bar.querySelector(".sbL"); if (!host) return;
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-x220", "1");
      if (f.k === "shelf"){
        b.textContent = "棚板 " + (f.n || 3) + "枚";
        b.onclick = function(){ openPad({title: "可動棚の棚板の数", unit: "枚", value: f.n || 3, done: function(v){ if (v){ pushUndo(); f.n = Math.max(1, Math.round(v)); save(); drawRoom(); } }}); };
      } else if (f.k === "rod"){
        b.textContent = "種類：" + (f.rd === "d" ? "ダブル" : "シングル");
        b.onclick = function(){ pickOne("カーテンレールの種類", [["s", "シングル"], ["d", "ダブル"]], function(v){ pushUndo(); f.rd = v; save(); drawRoom(); toast("カーテンレール：" + (v === "d" ? "ダブル" : "シングル")); }); };
      } else {
        var hkn = {spot: "スポット型（天井）", bar: "BAR型（天井）", wall: "壁付け"};
        b.textContent = "種類：" + (hkn[f.hk || "spot"] || hkn.spot);
        b.onclick = function(){ pickOne("室内物干しの種類", [["spot", "スポット型（天井付け）"], ["bar", "BAR型（天井付け）"], ["wall", "壁付け"]], function(v){ pushUndo(); f.hk = v; save(); drawRoom(); toast("室内物干し：" + ({spot: "スポット型", bar: "BAR型", wall: "壁付け"})[v]); }); };
      }
      host.appendChild(b);
    } catch(e){}
  };

  HB.__cad220 = {keys: Object.keys(ADD220)};
})();
