
/* ================= CAD-176：間取りで部屋タップ→部屋の編集 =================
   本人の実機報告（2026-11-11 16:25 動画）と確定（2回の「そう」）への対応。
   ・間取りで部屋の中をタップしたら、その部屋の編集が開く。
     中身は「部屋名／奥行き・横幅を数字で決める入口／床の仕上げの選択」。
   ・奥行き・横幅は CAD-139 の roomDimsFor/applyRoomDim をそのまま使う
     （間仕切りコントローラー内のチップと同じ物・同じ動き）。
   ・床は本物の床パネルのチップと同じ入口（CAD-138 の decideNow）を使い、
     適用は床仕様の部屋タップと全く同じ ltPlanClick 経由にする
     （rm 印・det・二重取り防止の引き算まで同一。座上げは #flBranch の
     工法＋仕上げの2段がそのまま決まる）。
   入口は2つ（優先順位は従来通り「物・壁が先」）:
   ①候補（pickCands）がゼロのタップ→その部屋の編集をすぐ開く。
   ②物・壁が選ばれる場所は、同じ場所を続けてタップして既存の
     「重なっている物を順に選ぶ」が一巡したら部屋の編集を開く
     （小さい部屋は候補ゼロの地点が無く、①だけでは届かないため）。
   道具を構えている時・消す/消しゴム・解体・なぞる（囲み）・床を構えて
   いる時・チュートリアル中は一切触らない。閉じる操作は「閉じる」。 */
(function(){
  "use strict";
  var roomSel176 = null;      // {pt:[x,y]} 部屋はタップした点で都度引き直す
  HB.__roomPt433 = function(){ return roomSel176 ? roomSel176.pt : null; };   /* CAD-433：開いている部屋の点（表示用に読むだけ） */
  var tapDown176 = null;      // pointerdown の記録（タップ判定用）
  var guardTap176 = null;     // CAD-399：バーを開いたタップの座標（そのタップの click の着地止め）
  var spot176 = {x: 0, y: 0, sig: "", n: 0};
  var zaForRoom176 = false;   // 部屋の編集から座上げの選択欄を開いている
  var multi375 = false;        // CAD-375：まとめて指定中（同じ床を続けて部屋へ入れる状態）
  HB.__multi375 = function(){ return multi375; };   /* 床の作り直し（2026-11-24）：構え中の別室タップの門番（blk50）が読む */
  var applying176 = false;    // 部屋の編集経由で床を適用している最中
  var barSig176 = "";

  var st176 = document.createElement("style");
  st176.textContent =
    "#stM #roomBar176{position:absolute;left:6px;right:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:8;background:#fff;border:2px solid #E8742C;border-radius:12px;padding:8px;touch-action:manipulation;max-height:40vh;overflow-y:auto}"
    + "#roomBar176[hidden]{display:none}"
    + "#roomBar176 .r1{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;font-size:15px;font-weight:800}"
    + "#roomBar176 .r1 button{min-height:40px;min-width:76px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:14px;font-weight:800;color:var(--ai);padding:0 10px}"
    + "#roomBar176 .rmDims176{display:flex;gap:6px;margin-bottom:8px}"
    + "#roomBar176 .rmDims176 button{flex:1;min-height:44px;font-size:14px;font-weight:700;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ai);padding:0 4px}"
    + "#roomBar176 .rmFlT176{font-size:12.5px;font-weight:700;color:#555;margin:2px 0 4px}"
    + "#roomBar176 .rmFl176{display:flex;flex-wrap:wrap;gap:6px}"
    + "#roomBar176 .rmFl176 button{flex:1 1 30%;min-height:42px;font-size:13.5px;font-weight:700;border:1px solid var(--line);border-radius:8px;background:#fff;color:#222;padding:0 4px}"
    + "#roomBar176 .rmFl176 button.on176{outline:3px solid #2563B0}"
    + "#roomBar176 .rmZaHint176{margin-top:8px;font-size:12.5px;color:#8A6D00;background:#FFF8DC;border:1px solid #F0D48A;border-radius:8px;padding:6px 8px}"
    + "#roomBar176 .rmMulti375{margin-top:8px}"
    + "#roomBar176 .rmMulti375>button{width:100%;min-height:44px;font-size:14px;font-weight:700;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ai);padding:0 4px}"
    + "#roomBar176 .rmMulti375.on375{display:flex;align-items:center;gap:8px;background:#FFF3E6;border:1.5px solid #E8742C;border-radius:8px;padding:0 6px 0 10px;min-height:44px;font-size:13px;font-weight:700;color:#8A4A00}"
    + "#roomBar176 .rmMulti375.on375 span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + "#roomBar176 .rmMulti375.on375>button{flex:0 0 auto;width:auto;min-width:76px;min-height:40px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:14px;font-weight:800;color:var(--ai);padding:0 10px}";
  document.head.appendChild(st176);

  function gatesOff176(){
    try {
      if (!HB.__pageM) return true;
      if (HB.__nbtut || (document.body && document.body.classList.contains("nbtutRun"))) return true;
      if (HB.__armedAny && HB.__armedAny()) return true;
      if (HB.__put || HB.__floorArm) return true;
      if (typeof ltTool !== "undefined" && ltTool) return true;
      if (typeof enclMode !== "undefined" && enclMode) return true;
      if (typeof eraMode !== "undefined" && eraMode) return true;
      if (typeof tatMode !== "undefined" && tatMode) return true;
      if (HB.__delMode || HB.__hgMode || HB.__partDraw) return true;
      if (typeof toolOpen !== "undefined" && toolOpen === "part") return true;
      return false;
    } catch(e){ return true; }
  }
  function roomAtPt176(pt){ try { return roomAt(pt[0], pt[1]); } catch(e){ return null; } }
  function roomRect176(pt){ try { return roomRectAt(pt[0], pt[1]); } catch(e){ return null; } }

  /* その部屋の「奥行」「横幅」の入口（CAD-139 の仕組みへの橋渡し）。
     部屋の辺に乗っている間仕切りを1本選び、roomDimsFor の結果から
     この部屋の分だけ返す。動かせる間仕切りが無い辺は入口自体を出さない
     （間仕切りコントローラーと同じ決まり）。 */
  function roomEntries176(pt){
    var rr = roomRect176(pt); if (!rr || rr.bad) return [];
    if (!HB.__roomDimsFor139 || !HB.__applyRoomDim139) return [];
    var P = S.parts2D || [], best = null, bestOv = 100;
    P.forEach(function(q){
      if (pState(q) === "remove") return;
      var vert = Math.abs(q.x1 - q.x2) < 1, horiz = Math.abs(q.y1 - q.y2) < 1;
      if (!vert && !horiz) return;
      var ov = 0;
      if (vert && (Math.abs(q.x1 - rr.x0) < 2 || Math.abs(q.x1 - rr.x1) < 2)) ov = Math.min(Math.max(q.y1, q.y2), rr.y1) - Math.max(Math.min(q.y1, q.y2), rr.y0);
      if (horiz && (Math.abs(q.y1 - rr.y0) < 2 || Math.abs(q.y1 - rr.y1) < 2)) ov = Math.min(Math.max(q.x1, q.x2), rr.x1) - Math.max(Math.min(q.x1, q.x2), rr.x0);
      if (ov > bestOv){ bestOv = ov; best = q; }
    });
    if (!best) return [];
    try { return HB.__roomDimsFor139(best).filter(function(en){ return en.cid === rr.cid; }); }
    catch(e){ return []; }
  }

  /* 四角い部屋だけ、今の床の表示名（記録の重なりの大きい物） */
  function roomFloorLabel176(pt){
    var rr = roomRect176(pt); if (!rr || rr.bad) return "";
    var by = {}, best = "", ba = 0;
    (S.tatami || []).forEach(function(r){
      var ix = Math.min(rr.x1, r.x1) - Math.max(rr.x0, r.x0), iy = Math.min(rr.y1, r.y1) - Math.max(rr.y0, r.y0);
      if (ix <= 0 || iy <= 0) return;
      var nm;
      if (r.za && r.det) nm = r.det.m === "age" ? "小上がり" : r.det.m === "pura" ? "プラ束" : "置き床";
      else if (r.fk) nm = (HB.__FLN || {})[r.fk] || r.fk;
      else nm = "畳";
      by[nm] = (by[nm] || 0) + ix * iy;
      if (by[nm] > ba){ ba = by[nm]; best = nm; }
    });
    return best;
  }

  var FLCHIPS176 = ["flComp", "floorFin", "flCF", "flMuku", "flMuku30", "flDoma", "za", "tatami"];
  /* CAD-367：床パネル（#floorPanel）と座上げの選択欄（#flBranch）を、
     部屋バーの中へ移す／元の場所へ戻す。パネルは背景の絵つきの本物を
     そのまま動かす（絵の付け先は #floorPanel のままなので見た目は不変）。
     バーの innerHTML を作り直す前に必ず parkFl367 で戻す（中に入れたまま
     作り直すと、パネルごと消えてしまうため）。 */
  function parkFl367(){
    var host = $("rmFlHost367"); if (!host) return;
    var anchor = document.getElementById("toolCh3") || document.getElementById("toolTabs");
    if (!anchor) return;
    var p = $("floorPanel"), br = $("flBranch");
    if (p && p.parentNode === host) anchor.insertAdjacentElement("afterend", p);
    if (br && br.parentNode === host){ if (p) p.insertAdjacentElement("afterend", br); else anchor.insertAdjacentElement("afterend", br); }
    if (p){ p.hidden = true; p.style.display = "none"; }   /* 戻したパネルは隠す（バー内へ移す時に hostFl367 が出す） */
  }
  function hostFl367(){
    var host = $("rmFlHost367"); if (!host) return;
    var p = $("floorPanel"); if (!p) return;
    host.appendChild(p);
    var br = $("flBranch"); if (br) host.appendChild(br);
    p.hidden = false; p.style.display = "flex";
  }
  /* CAD-399：今の手順（手順モジュールが無い時は従来どおり「床」＝全部入りで扱う） */
  function stepNow176(){ try { return HB.__step399 ? HB.__step399() : "floor"; } catch(e){ return "floor"; } }
  /* 床の作り直し（2026-11-24）：床の手順で部屋バーが開いている間、図面の上端に
     重なる段（#allFlRow401）はタップを通す。バーの分だけ図面を縮めると
     （refit400）、上端の部屋（トイレ・UB）の中心が「囲んで一部だけ」ボタン等に
     重なってタップが届かなくなる事を実測で確認したための手当て。
     「全部の部屋の床」ボタンだけは押せるままにする（押せばバーは閉じて開く）。 */
  function ovRowTapThru176(on){
    try {
      var row = document.getElementById("allFlRow401"); if (!row) return;
      var encl = document.getElementById("encl430");
      var all = document.getElementById("allFlBtn401");
      if (on && stepNow176() === "floor"){
        row.style.pointerEvents = "none";
        if (encl) encl.style.display = "none";
        if (all) all.style.pointerEvents = "auto";
      } else {
        row.style.pointerEvents = "";
        if (encl) encl.style.display = "";
        if (all) all.style.pointerEvents = "";
      }
    } catch(e){}
  }
  function renderRoomBar176(){
    var bar = $("roomBar176"); if (!bar) return;
    parkFl367();   /* CAD-367：作り直す前に床パネルを元の場所へ戻す */
    if (!roomSel176){ bar.hidden = true; bar.innerHTML = ""; barSig176 = ""; try { document.body.classList.remove("rmSel367"); } catch(e){} ovRowTapThru176(false); return; }
    ovRowTapThru176(true);
    var rm = roomAtPt176(roomSel176.pt);
    if (!rm){ closeRoom176(); return; }
    var nm = roomLbl(rm);
    var entries = roomEntries176(roomSel176.pt);
    var fl = roomFloorLabel176(roomSel176.pt);
    barSig176 = rm.cid + "|" + nm + "|" + entries.map(function(en){ return en.dim + en.cur; }).join(",") + "|" + fl + "|" + (zaForRoom176 ? "z" : "") + "|" + (HB.__floorArm || "") + "|s" + stepNow176();
    var h = "<div class='r1'><button id='rmName176' type='button' style='background:none;border:none;font:inherit;font-weight:900;color:inherit;padding:4px 0;text-align:left'>🚪" + nm + "の部屋</button><span><button id='rmClose176' type='button'>閉じる</button></span></div>";   /* CAD-366：題名を押すと名前を変えるシートが開く */
    if (entries.length){
      h += "<div class='rmDims176'>" + entries.map(function(en, ix){
        return "<button type='button' data-rmdim='" + ix + "'>🚪" + nm + (en.dim === "w" ? "横幅 " : "奥行 ") + fmt(en.cur) + "</button>";
      }).join("") + "</div>";
    }
    var slim399 = stepNow176() !== "floor";
    if (slim399){
      /* CAD-399：床の手順以外では床まわりを出さない（床は床の手順だけ、の線引き）。
         床パネルは parkFl367 で元の場所へ戻したまま（移さない）。 */
      h += "<div class='rmMulti375'><button type='button' id='rmGoFloor399'>床を決める</button></div>";
    } else {
    h += "<div class='rmFlT176'>床の仕上げ" + (fl ? "（今：" + fl + "）" : "") + "</div>";
    /* CAD-375：まとめて指定の行。まとめ中は状態と「終了」、止めている時は入口ボタン。
       置き場所はラベルの直下：バーの最下行は下の大きなボタンに被さって押せないため */
    if (multi375){
      var fln375 = (HB.__FLN && HB.__floorArm && HB.__FLN[HB.__floorArm]) || "床";
      h += "<div class='rmMulti375 on375'><span>まとめて指定中：" + fln375 + "</span><button type='button' id='rmMultiEnd375'>終了</button></div>";
    } else {
      h += "<div class='rmMulti375'><button type='button' id='rmMultiBtn375'>他の部屋もまとめて</button></div>";
    }
    h += "<div id='rmFlHost367'></div>";   /* CAD-367：ここへ本物の床パネル（背景の絵つき・畳と小上がり入り）を移す。文字だけのチップ並びは廃止 */
    if (zaForRoom176) h += "<div class='rmZaHint176'>座上げの選択欄が、道具の列の所に出ています。工法と上の仕上げを選ぶと、この部屋に入ります。</div>";
    }
    bar.innerHTML = h;
    bar.hidden = false;
    try { bar.style.paddingBottom = slim399 ? "78px" : ""; } catch(e){}   /* CAD-399：細いバーは短く、最下行のボタンが下の固定ボタン帯（#toolTabs・z45）に被さって押せなくなるため、細い時だけ下に余白を足してボタンを持ち上げる */
    try { document.body.classList.add("rmSel367"); } catch(e){}   /* CAD-367：部屋の選択中は下の「置く」を隠す */
    if (!slim399) hostFl367();   /* CAD-367：床パネルをバーの中へ移す（CAD-399：床の手順の時だけ） */
    bar.querySelector("#rmClose176").onclick = function(){ closeRoom176(); };
    var gf399 = bar.querySelector("#rmGoFloor399");
    if (gf399) gf399.onclick = function(){ if (HB.__setStep399) HB.__setStep399("floor"); renderRoomBar176(); };
    var mb375 = bar.querySelector("#rmMultiBtn375");
    if (mb375) mb375.onclick = function(){
      if (!HB.__floorArm){ toast("先に床の種類を選んでください"); return; }
      multi375 = true;
      toast("他の部屋をタップすると、同じ床になります");
      renderRoomBar176();
    };
    var me375 = bar.querySelector("#rmMultiEnd375");
    if (me375) me375.onclick = function(){ endMulti375(); };
    var nb176 = bar.querySelector("#rmName176"); if (nb176) nb176.onclick = function(){ roomNameSheet(rm); };
    bar.querySelectorAll("[data-rmdim]").forEach(function(b){
      b.onclick = function(){
        var en = entries[+b.dataset.rmdim]; if (!en) return;
        openPad({title: nm + "の" + (en.dim === "w" ? "横幅" : "奥行"), unit: "mm", value: en.cur, done: function(v){
          if (!v) return;
          var fin = HB.__applyRoomDim139(en, Math.round(v));
          save(); drawPlan();
          var nd = en.side === "x0" ? en.rect.x1 - fin : en.side === "x1" ? fin - en.rect.x0 : en.side === "y0" ? en.rect.y1 - fin : fin - en.rect.y0;
          toast(nm + "の" + (en.dim === "w" ? "横幅" : "奥行") + "を " + fmt(Math.round(nd)) + " にしました");
          renderRoomBar176();
        }});
      };
    });
    bar.querySelectorAll("[data-rmfl]").forEach(function(b){
      b.onclick = function(){ roomFloorPick176(b.dataset.rmfl); };
    });
  }

  /* CAD-375：まとめて指定を終わる（構えも落とす） */
  function endMulti375(){
    multi375 = false;
    closeRoom176();   /* CAD-397：「終了」では構えだけでなくシート（バー）まで閉じる（従来は構えが落ちるだけでシートが残った） */
    toast("まとめて指定を終了しました");
  }
  function disarmFloor176(){
    HB.__floorArm = null; HB.__zaActive138 = false; HB.__flBlinkChip140 = null;
  }
  /* CAD-384: 床の構え一式（部屋決め・囲みの両方／まとめて指定・座上げの
     選択欄・決めた内容の保留まで）を落とす共通の入口。道具の持ち替え
     （タブ・葉・ラジアル・他の構えが立った時）から呼ばれる。
     床の作業中でなければ何もしない（false）。 */
  HB.__floorOff384 = function(toastIt){
    var hadPend = false;
    if (HB.__floorPendOff384){ try { hadPend = !!HB.__floorPendOff384(); } catch(e){} }
    var was = !!(HB.__floorArm || multi375 || zaForRoom176 || hadPend);
    if (!was && !HB.__zaActive138 && !HB.__flBlinkChip140) return false;
    multi375 = false; zaForRoom176 = false;
    disarmFloor176();
    var p = document.getElementById("floorPanel");
    if (p) p.querySelectorAll("[data-flk]").forEach(function(x){ x.classList.remove("armBlink"); });
    if (roomSel176){ try { renderRoomBar176(); } catch(e){} }
    if (toastIt && was) toast("床の指定をやめました");
    return true;
  };
  /* 床チップ: 本物の床パネルのチップを押すのと全く同じ入口を使い、
     立った構えでこの部屋へ ltPlanClick（床仕様の部屋タップその物）を
     通して適用する。適用後は構えを落とす（部屋の編集から1回だけ）。 */
  function roomFloorPick176(fk){
    if (!roomSel176) return;
    var real = document.querySelector('#floorPanel [data-flk="' + fk + '"]');
    if (!real){ toast("床仕様のタブから選んでください"); return; }
    if (fk === "za"){ zaForRoom176 = true; applying176 = true; real.click(); applying176 = false; renderRoomBar176(); return; }
    applying176 = true;
    real.click();
    setTimeout(function(){
      try { if (HB.__floorArm && roomSel176) ltPlanClick([roomSel176.pt[0], roomSel176.pt[1]]); } catch(e){}
      disarmFloor176();
      applying176 = false;
      renderRoomBar176();
    }, 30);
  }
  /* 座上げの仕上げが選ばれたら（#flBranch の2段が決まったら）この部屋へ。
     捕捉（capture）で受ける事：仕上げボタンの自身の処理（decideNow→
     closeBar138）が #flBranch の中身を消してからバブルが届くため、
     バブル段階ではボタンが既に外れていて closest が届かない（実測）。 */
  document.addEventListener("click", function(e){
    if (!zaForRoom176 || !roomSel176) return;
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#flBranch [data-zcan]")){ zaForRoom176 = false; renderRoomBar176(); return; }
    if (t.closest("#flBranch [data-zf]")){
      setTimeout(function(){
        if (!zaForRoom176 || !roomSel176) return;
        if (HB.__floorArm){
          zaForRoom176 = false; applying176 = true;
          try { ltPlanClick([roomSel176.pt[0], roomSel176.pt[1]]); } catch(er){}
          disarmFloor176(); applying176 = false;
          renderRoomBar176();
        }
      }, 40);
    }
  }, true);

  function openRoom176(pt){
    if (document.getElementById("placeActions24")) return;
    roomSel176 = {pt: [pt[0], pt[1]]};
    spot176.n = 0;
    try { sel = null; } catch(e){}
    try { drawSelBar(); } catch(e){}
    renderRoomBar176();
    try { drawPlan(); } catch(e){}
    /* 床の作り直し（2026-11-24）：水色点滅の印は drawPlan の後段（__dpPost176）
       が描くが、指が触れている間は drawPlan が静定後へ回されるため、選択と
       同時に印が出なかった（実測）。選択を変えたこの場所で後段を直接呼び、
       印を選択とそろえる（後段は冪等で、遅れて来た drawPlan が描き直しても
       同じ物になる）。 */
    try { if (HB.__dpPost176) HB.__dpPost176(); } catch(e){}
  }
  HB.__openRoomContext24=openRoom176;
  function closeRoom176(){
    if (zaForRoom176){ var zc = document.querySelector("#flBranch [data-zcan]"); if (zc) zc.click(); zaForRoom176 = false; }
    if (multi375){ multi375 = false; disarmFloor176(); }   /* CAD-375：バーが閉じたら、まとめて指定も終わる（構えも落とす） */
    else if (HB.__floorArm){ disarmFloor176(); }   /* CAD-384：まとめて指定でなくても、バーが閉じたら床の構えは必ず落とす */
    if (HB.__floorPendOff384){ try { HB.__floorPendOff384(); } catch(e){} }   /* CAD-384：決めた内容の保留と座上げの選択欄も落とす */
    roomSel176 = null;
    parkFl367();   /* CAD-367：床パネルを元の場所へ戻してからバーを空にする */
    try { document.body.classList.remove("rmSel367"); } catch(e){}
    var bar = $("roomBar176"); if (bar){ bar.hidden = true; bar.innerHTML = ""; }
    barSig176 = "";
    ovRowTapThru176(false);   /* 床の作り直し（2026-11-24）：上の段のタップ通しを戻す */
    try { if (HB.__dpPost176) HB.__dpPost176(); } catch(e){}   /* 印も選択と同時に消す（openRoom176 と対） */
  }
  HB.__closeRoom176 = closeRoom176;

  /* CAD-397：通常モードでは、バーを開いている部屋への床の適用が終わったら、
     その場でシートを閉じて構えも落とす（翔伍の実機指摘 2026-11-19：
     「フローリング選んだら表示消さないと図面みえない」。あわせて、適用後に
     構えが残って次の部屋タップが意図せず同じ床を入れてしまう事も無くなる）。
     適用の実体（__ltSeg50）は道具の列からの連続指定でも使うため、閉じる処理は
     実体の中ではなく、バー文脈の適用を検出した側（ここ）に置く。
     まとめて指定中は閉じない（続けて部屋をタップして入れるのが役目）。 */
  if (HB.__ltSeg50 && !HB.__ltSeg50.__d397){
    var origLt397 = HB.__ltSeg50;
    var wrappedLt397 = function(mm){
      var r397 = origLt397.apply(this, arguments);
      try {
        /* 床の作り直し（2026-11-24）：別室タップが「選択の切り替え」だった時は、
           適用ではないので閉じない（切り替え先のバーを開いたままにする）。 */
        if (HB.__tapSelectSwitch && HB.__tapSelectSwitch === mm){ HB.__tapSelectSwitch = 0; return r397; }   /* 床の作り直し（2026-11-25）：照合は mm の同一性で行う（時刻の窓は使わない） */
        if (r397 && roomSel176 && !multi375){
          var appliedRm397 = roomAtPt176(mm), barRm397 = roomAtPt176(roomSel176.pt);
          if (appliedRm397 && barRm397 && appliedRm397.cid === barRm397.cid) closeRoom176();
        }
      } catch(e){}
      return r397;
    };
    wrappedLt397.__d397 = true;
    HB.__ltSeg50 = wrappedLt397;
  }

  /* 画面を移動したら閉じる：旧 go ラッパー（別名 _go176）は段階1で blk02 の統合 go へ畳み込み済み（前段として取り込み。
     閉じる実体は HB.__closeRoom176（上で登録済み）を統合 go が使う）。 */

  /* 選んでいる部屋の輪郭（ピンクの点線。光るのは部屋の線だけ）
     旧 drawPlan ラッパー（別名 _dp176）は段階1で blk02 の統合 drawPlan へ畳み込み済み（後段として取り込み）。
     後段の実体はこの IIFE の局所（roomSel176・roomRect176・roomAtPt176）を使うため、旧後段の本体そのままを
     HB 内部専用の口として登録だけ残す（registry の94種には含めない）。 */
  HB.__dpPost176 = function(){
    /* CAD-301：選択表示は「輪郭の線だけ」。塗りは全廃（選んでも床の色は変わらない）。
       四角でない部屋は、セルの境界をつないだ輪郭を描く（形に沿って枠が出る）。
       CAD-373：点滅は廃止（静止表示）。輪郭その物のピンク破線は従来通り。 */
    try {
        var old = document.getElementById("roomOut176"); if (old) old.remove();
        if (roomSel176 && HB.__pageM){
          var rr = roomRect176(roomSel176.pt), svg = $("plan"), T = HB.__planT;
          if (svg && T){
            var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
            g.setAttribute("id", "roomOut176"); g.setAttribute("pointer-events", "none");
            var done = false;
            if (rr && !rr.bad){
              var rc = document.createElementNS("http://www.w3.org/2000/svg", "rect");
              rc.setAttribute("x", rr.x0 * T.s + T.ox); rc.setAttribute("y", rr.y0 * T.s + T.oy);
              rc.setAttribute("width", (rr.x1 - rr.x0) * T.s); rc.setAttribute("height", (rr.y1 - rr.y0) * T.s);
              rc.setAttribute("fill", "none");
              rc.setAttribute("stroke", "#FF00C8"); rc.setAttribute("stroke-width", "3"); rc.setAttribute("stroke-dasharray", "7 5");
              var vr = document.createElementNS("http://www.w3.org/2000/svg", "rect");
              vr.setAttribute("x", rr.x0 * T.s + T.ox); vr.setAttribute("y", rr.y0 * T.s + T.oy);
              vr.setAttribute("width", (rr.x1 - rr.x0) * T.s); vr.setAttribute("height", (rr.y1 - rr.y0) * T.s);
              vr.setAttribute("fill", "rgba(0,176,240,.13)"); vr.setAttribute("stroke", "none"); vr.setAttribute("class", "roomVeil588");
              g.appendChild(vr);
              g.appendChild(rc); done = true;
            } else {
              var rm2 = roomAtPt176(roomSel176.pt);
              if (rm2 && rm2.cells && rm2.cells.length){
                var R = roomsCalc(), NX = R.NX, stp = R.st, bx = R.b.x0, by = R.b.y0, set = {};
                rm2.cells.forEach(function(k){ set[k] = 1; });
                var hE = {}, vE = {};
                rm2.cells.forEach(function(k){
                  var ci = k % NX, cj = (k - ci) / NX;
                  if (!set[k - NX]) (hE[cj] = hE[cj] || []).push(ci);
                  if (!set[k + NX]) (hE[cj + 1] = hE[cj + 1] || []).push(ci);
                  if (ci === 0 || !set[k - 1]) (vE[ci] = vE[ci] || []).push(cj);
                  if (ci === NX - 1 || !set[k + 1]) (vE[ci + 1] = vE[ci + 1] || []).push(cj);
                });
                var runs = function(arr){
                  arr.sort(function(a, b){ return a - b; });
                  var out = [], s0 = null, pv = null;
                  arr.concat([Infinity]).forEach(function(v){
                    if (s0 === null){ s0 = v; pv = v; return; }
                    if (v === pv + 1){ pv = v; return; }
                    out.push([s0, pv]); s0 = v; pv = v;
                  });
                  return out;
                };
                var d = "";
                Object.keys(hE).forEach(function(gy){
                  var y = (by + (+gy) * stp) * T.s + T.oy;
                  runs(hE[gy]).forEach(function(rn){
                    var X0 = (bx + rn[0] * stp) * T.s + T.ox, X1 = (bx + (rn[1] + 1) * stp) * T.s + T.ox;
                    d += "M" + X0 + " " + y + "L" + X1 + " " + y;
                  });
                });
                Object.keys(vE).forEach(function(gx){
                  var x = (bx + (+gx) * stp) * T.s + T.ox;
                  runs(vE[gx]).forEach(function(rn){
                    var Y0 = (by + rn[0] * stp) * T.s + T.oy, Y1 = (by + (rn[1] + 1) * stp) * T.s + T.oy;
                    d += "M" + x + " " + Y0 + "L" + x + " " + Y1;
                  });
                });
                if (d){
                  var dv = "";
                  rm2.cells.forEach(function(k){ var ci2 = k % NX, cj2 = (k - ci2) / NX, vx = (bx + ci2 * stp) * T.s + T.ox, vy = (by + cj2 * stp) * T.s + T.oy, vs = stp * T.s; dv += "M" + vx + " " + vy + "h" + vs + "v" + vs + "H" + vx + "Z"; });
                  if (dv){
                    var vp = document.createElementNS("http://www.w3.org/2000/svg", "path");
                    vp.setAttribute("d", dv);
                    vp.setAttribute("fill", "rgba(0,176,240,.13)"); vp.setAttribute("stroke", "none"); vp.setAttribute("class", "roomVeil588");
                    g.appendChild(vp);
                  }
                  var pth = document.createElementNS("http://www.w3.org/2000/svg", "path");
                  pth.setAttribute("d", d);
                  pth.setAttribute("fill", "none");
                  pth.setAttribute("stroke", "#FF00C8"); pth.setAttribute("stroke-width", "3"); pth.setAttribute("stroke-dasharray", "7 5");
                  g.appendChild(pth); done = true;
                }
              }
            }
            if (done) svg.appendChild(g);
          }
        }
    } catch(e){}
  };

  /* タップの入口: pointerdown で記録し、pointerup（本体の選択処理の後）で判定 */
  var wrap176 = $("planWrap");
  if (wrap176) wrap176.addEventListener("pointerdown", function(e){
    if (e.isPrimary === false || tapDown176){ tapDown176 = null; return; }
    if (gatesOff176()){ tapDown176 = null; return; }
    var t = e.target;
    if (!t || !t.closest || !t.closest("#plan")){ tapDown176 = null; return; }
    var mm = null;
    try { mm = toMM(planPt(e)); } catch(er){}
    if (!mm){ tapDown176 = null; return; }
    var cs = [];
    try { cs = pickCands(mm) || []; } catch(er){ cs = []; }
    tapDown176 = {cx: e.clientX, cy: e.clientY, t: Date.now(), mm: mm, maxDev: 0,
      selBefore: (typeof sel !== "undefined" && sel) ? sel.t + ":" + sel.i : null,
      cands: cs.map(function(c){ return c.t + ":" + c.i; })};
  }, true);
  /* 床の作り直し（2026-11-24）：タップ判定は「動きの量」だけで行う（時間制限は廃止）。
     押している間の最大のずれを記録しておき、離した時にそれで判定する。
     バーを開いた直後の重い瞬間（処理に数秒かかる事がある）でも、動いていなければ
     タップとして扱い、捨てない。blk177 の tapRec177 と同じ型。 */
  if (wrap176) wrap176.addEventListener("pointermove", function(e){
    if (!tapDown176 || e.isPrimary === false) return;
    var dev = Math.hypot(e.clientX - tapDown176.cx, e.clientY - tapDown176.cy);
    if (dev > tapDown176.maxDev) tapDown176.maxDev = dev;
  }, true);
  if (wrap176) wrap176.addEventListener("pointercancel", function(){ tapDown176 = null; }, true);
  var plan176 = $("plan");
  if (plan176) plan176.addEventListener("pointerup", function(e){
    var d = tapDown176; tapDown176 = null;
    if (!d || gatesOff176()) return;
    if (HB.__lockRoom443 && HB.__lockRoom443()) return;   /* CAD-443：部屋（床）は ②床 と ⑤見直し だけ */
    /* 床の作り直し（2026-11-24）：700ms の時間制限を廃止。判定は動きの量だけ
       （押した所からの最大のずれと、離した所のずれの両方が 14px 以内ならタップ）。
       旧判定は、バーを開いた直後の重い処理で pointerdown→up の間隔が数秒に
       なる事があり、一瞬のタップでも捨てられ「部屋が選べない」主因だった。 */
    if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) > 14 || (d.maxDev || 0) > 14){ spot176.n = 0; return; }
    var mm = d.mm;
    /* 照明は pickCands の対象外で別に選ぶ物なので、その近くは任せる。
       ただし床の手順では照明はタップ対象にしない（本人の指示・2026-11-24）：
       照明の周り 260mm の無反応地帯を床の手順だけ外し、部屋を選べる様にする。 */
    var nearLight = false;
    try { nearLight = stepNow176() !== "floor" && !window.__hide369 && (S.lights || []).some(function(l){ return Math.hypot(l.x - mm[0], l.y - mm[1]) < 260; }); } catch(er){}   /* CAD-369：物を隠している間は照明の近くの床も触れる */
    if (nearLight) return;
    var rm = roomAtPt176(mm);
    if (!d.cands.length){
      spot176.n = 0;
      if (rm){ guardTap176 = {x: d.cx, y: d.cy, t: Date.now()}; openRoom176(mm); }
      else if (roomSel176) closeRoom176();
      return;
    }
    if (d.selBefore && d.cands.indexOf(d.selBefore) >= 0 && rm){
      var sig = d.cands.join(",");
      if (Math.hypot(d.cx - spot176.x, d.cy - spot176.y) < 24 && sig === spot176.sig) spot176.n++;
      else { spot176.x = d.cx; spot176.y = d.cy; spot176.sig = sig; spot176.n = 1; }
      if (spot176.n >= d.cands.length){
        spot176.n = 0;
        guardTap176 = {x: d.cx, y: d.cy, t: Date.now()};
        openRoom176(mm);
      }
    } else spot176.n = 0;
  }, false);

  /* CAD-399：バーを開いたタップの click が、開いた直後のバーのボタン（題名など）に
     着地して「部屋の名前シート」が勝手に開く事がある（CAD-397 の確認で発見）。
     開いたタップと同じ座標・直後の click がバー内へ届いた時だけ、その click を止める。
     本物の次のタップは座標か時間で外れるため、止めるのは開いたタップの続きだけ。 */
  document.addEventListener("click", function(e){
    if (!guardTap176) return;
    var g = guardTap176; guardTap176 = null;
    if (Date.now() - g.t > 800) return;
    if (Math.abs(e.clientX - g.x) > 6 || Math.abs(e.clientY - g.y) > 6) return;
    var t = e.target;
    if (t && t.closest && t.closest("#roomBar176")){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* 状態の追随: 物が選ばれた・画面が変わった・部屋が無くなったら閉じる */
  setInterval(function(){
    try {
      if (!roomSel176 || applying176 || zaForRoom176) return;
      if (multi375 && !HB.__floorArm){ multi375 = false; renderRoomBar176(); }   /* CAD-375：×で構えが落ちたら、まとめて指定も終わる */
      if (!HB.__pageM){ closeRoom176(); return; }
      if (typeof sel !== "undefined" && sel){ closeRoom176(); return; }
      if ((typeof enclMode !== "undefined" && enclMode) || HB.__put){ closeRoom176(); return; }   /* CAD-367：床を構えてもバーは閉じない（バー内のパネルで構えるのが新しい形。構えた床は部屋タップ／囲みで従来どおり付く） */
      var rm = roomAtPt176(roomSel176.pt);
      if (!rm){ closeRoom176(); return; }
      var nm = roomLbl(rm), entries = roomEntries176(roomSel176.pt), fl = roomFloorLabel176(roomSel176.pt);
      var sig = rm.cid + "|" + nm + "|" + entries.map(function(en){ return en.dim + en.cur; }).join(",") + "|" + fl + "||" + (HB.__floorArm || "") + "|s" + stepNow176();
      if (sig !== barSig176) renderRoomBar176();
    } catch(e){}
  }, 300);
})();
