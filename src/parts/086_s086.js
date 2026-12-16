
/* ================= CAD-138：床仕様の「決定／さらにこだわる」枝分かれ＋座上げ =================
   本人の設計（2026-11-10 確定・実行指示）:
   ・床仕様の項目を押すと「決定」と「さらにこだわる」が出る。決定＝標準の内容で即、
     図面に反映して終わり。どの深さでも決定で終われる。派生の順番は現場の流れ順、
     選択肢はよく使われる物から左に並べる。
   ・座上げ（新設の親項目）→ 置き床／小上がり／プラ束。高さ必須。その上の仕上げ材で
     見積の下地が決まる（CF→床用合板9mm、フローリング→直張り／捨て張り）。
   ・座上げを置いたら「下の仕上げは見積から引きますか？」を聞く（引く＝従来通り
     本体床から差し引き／引かない＝下まで張り伸ばす前提で足し戻す）。
   ・配置で選んだ内容は、仕様画面の一覧「決め直す」から同じ内容を直せる（同じ det データ）。
   ・初めて決定ボタンが出た時だけ、決定ボタンの点滅＋一文で「あとから仕様で決め直せます」。
   実装の要点:
   ・新規レコードにだけ det（詳細）／za（座上げ）を持たせる。既存レコードは137と全く同じ拾い。
   ・標準（決定だけ）の拾いは137と同一になるよう、標準の価格キーは従来キーへ寄せ、
     __floorRows では従来経路（floorFin・5%増し）に乗せ、派生分だけ __trimRows で足す。
   ・選択肢は branch-options-floor.md の「確定」だけ。「裏取れず」は入れていない。 */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var FTN_KEYS = ["flComp", "floorFin", "flCF", "flMuku", "flMuku30", "flDoma", "flOki", "flAge", "flSheet"];

  /* ---------- 選択肢（確定分のみ・よく使われる物から左） ---------- */
  var CFT = [["home", "住宅用"], ["doso", "土足OK"], ["sound", "遮音"], ["pet", "ペット対応"], ["cushion", "衝撃吸収"]];
  var CFKEY = {doso: "flCFD", sound: "flCFS", pet: "flCFP", cushion: "flCFC"};
  var CFROWN = {doso: "土足用", sound: "遮音", pet: "ペット対応", cushion: "衝撃吸収"};
  var SP = [["nara", "ナラ"], ["hinoki", "ヒノキ"], ["sugi", "スギ"], ["sakura", "サクラ"], ["kuri", "クリ"], ["pine", "パイン"], ["walnut", "ウォールナット"], ["kaba", "カバ"], ["tamo", "タモ"], ["teak", "チーク"]];
  var MFIN = [["none", "無塗装"], ["uv", "UV塗装"], ["urethane", "ウレタン塗装"], ["oil", "オイル仕上げ"], ["wax", "ワックス"], ["color", "着色塗装"]];
  var DOMA = [["mortar", "モルタル金ゴテ"], ["brush", "刷毛引き"], ["araidashi", "洗い出し"], ["tile", "タイル張り"], ["stone", "石張り"], ["sanwado", "三和土"], ["ptile", "Pタイル"], ["stamp", "スタンプ"], ["color", "カラー"], ["tousui", "透水性"]];
  var DOMAKEY = {araidashi: "domaArai", tile: "domaTile", stone: "domaStone", sanwado: "domaSan", ptile: "domaPT", stamp: "domaStamp", color: "domaColor", tousui: "domaTou"};
  var OKIT = [["std", "標準"], ["sound", "遮音"], ["high", "高遮音"], ["strong", "補強・耐荷重"], ["insul", "断熱"]];
  var OKIKEY = {sound: "flOkiS", high: "flOkiSS", strong: "flOkiK", insul: "flOkiD"};
  var TATT = [["hon", "本畳"], ["hanjo", "半畳"], ["ryukyu", "琉球畳"], ["daitai", "ダイケン畳"]];

  function optLabel(o, v){ for (var i = 0; i < o.length; i++) if (String(o[i][0]) === String(v)) return o[i][1]; return String(v); }
  function cfLabel(v){ return optLabel(CFT, v); }
  function finLabel(f){ return f === "floorFin" ? "フロアタイル" : f === "flCarpet" ? "タイルカーペット" : f === "flMuku" ? "無垢板" /* CAD-1124：今までは「畳」と出ていた */ : f === "flCF" ? "クッションフロア" : f === "flComp" ? "フローリング" : f === "carpet" ? "カーペット" : f === "tatami" ? "畳" : f === "none" ? "仕上げなし" : "畳"; }
  function area138(r){ return (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6; }

  /* ---------- 質問リスト（派生の順番＝現場の流れ） ---------- */
  function qs138(kind, det){
    if (kind === "za") return zaQs(det);
    if (kind === "flComp") return [
      {k: "mat", t: "材料", o: [["comp", "複合フローリング"], ["hikiban", "挽板フローリング"]]},
      {k: "paint", t: "塗装", o: [["uv", "UV塗装"], ["oil", "オイル仕上げ"], ["none", "無塗装"]]}];
    if (kind === "flCF") return [{k: "cf", t: "種類", o: CFT}];
    if (kind === "flMuku"){
      var q = [
        {k: "t", t: "厚み", o: [[15, "15mm"], [12, "12mm"], [30, "30mm"]]},
        {k: "sp", t: "樹種", o: SP},
        {k: "fin", t: "仕上げ", o: MFIN}];
      if (det.fin === "urethane" || det.fin === "uv") q.push({k: "color", t: "色", o: [["clear", "クリア"], ["tinted", "着色"]]});
      return q;
    }
    if (kind === "flDoma") return [{k: "doma", t: "仕上げ", o: DOMA}];
    if (kind === "tatami") return [{k: "tat", t: "種類", o: TATT}];
    return [];
  }
  function zaQs(det){
    var q = [{k: "m", t: "工法", o: [["oki", "置き床"], ["age", "小上がり"], ["pura", "プラ束"]]}];
    var hs = det.m === "age" ? [150, 200, 250, 300, 350, 400] : det.m === "pura" ? [150, 200, 250, 300, 400, 500] : [45, 60, 80, 100, 150, 200];
    if (det.m === "oki" && window.OK1124 && OK1124.zaOn(det)){   /* CAD-1124：組み方で入らない高さは出さない */
      var o23 = OK1124.norm(det.ok), mn23 = OK1124.minH(o23, det.fin), sd23 = OK1124.stdH(o23, det.fin);
      hs = o23.ts === "oa" || o23.ts === "none" ? [sd23] : hs.filter(function(v){ return v >= mn23; }).concat([sd23, sd23 + 50, sd23 + 100]).filter(function(v, n, a){ return a.indexOf(v) === n; }).sort(function(a, b){ return a - b; }).slice(0, 6);
    }
    q.push({k: "h", t: "高さ（FLから）", o: hs.map(function(v){ return [v, v + "mm"]; }), num: true});
    if (det.m === "oki"){
      q.push({k: "okiT", t: "タイプ", o: OKIT});
      if (det.okiT === "sound" || det.okiT === "high") q.push({k: "ll", t: "遮音等級", o: [["45", "LL-45"], ["none", "指定なし"]]});
      if (window.OK1124 && (!det.okiT || det.okiT === "std")) q.push({k: "okp", t: "組み方", btn: det.ok ? OK1124.short(det.ok) : "選ぶ（束・根太・合板で見積もります）", o: [["c", ""]]});   /* CAD-1124：置き床の組み方（src/ok1124.js）。押すと、絵を見ながら決める1枚の画面 */
    }
    var fins = det.m === "oki" && window.OK1124 && OK1124.zaOn(det) && det.ok.ts === "oa" ? [["flCarpet", "タイルカーペット"], ["none", "仕上げなし"]]   /* CAD-1124：OAフロアの上 */
      : det.m === "oki" ? [["none", "仕上げなし"], ["flComp", "フローリング"], ["floorFin", "フロアタイル"], ["flCF", "クッションフロア"], ["flCarpet", "タイルカーペット"], ["tatami", "畳"]].concat(det.fin === "carpet" ? [["carpet", "カーペット"]] : [])   /* CAD-1124：フロアタイル・タイルカーペットも（前の「カーペット」は、選んである記録にだけ出す） */
      : det.m === "age" ? [["tatami", "畳"], ["flComp", "フローリング"], ["flCF", "クッションフロア"], ["carpet", "カーペット"]]
      : [["flComp", "フローリング"], ["flCF", "クッションフロア"], ["carpet", "カーペット"], ["tatami", "畳"]];
    q.push({k: "fin", t: "上の仕上げ", o: fins, wide: fins.length > 5});
    if (det.fin === "flCF") q.push({k: "cf", t: "CFの種類", o: CFT});
    if (det.fin === "flComp" && det.m !== "pura") q.push({k: "flsub", t: "張り方", o: [["choku", "直張り"], ["sute", "捨て張り"]]});
    q.push({k: "under", t: "座上げの下の床仕上げは？", o: [[true, "見積から引く"], [false, "引かない（下まで張り伸ばす）"]]});
    return q;
  }

  /* ---------- 標準値（決定だけ押した時＝137と同じ前提） ---------- */
  function stdZa138(m){
    /* CAD-168: 配置では「下の床を引くか」を聞かないため、既定は見積の原則
       「高めに拾う」に従い under=false（下の仕上げは引かずに数える）。
       仕様画面の決め直しでは今まで通り切り替えられる。 */
    if (m === "age") return {za: 1, m: "age", h: 300, fin: "tatami", cf: "home", flsub: "choku", under: false};
    if (m === "pura") return {za: 1, m: "pura", h: 200, fin: "flComp", cf: "home", flsub: "choku", under: false};
    var z1124 = {za: 1, m: "oki", h: 100, okiT: "std", ll: "45", fin: "none", cf: "home", flsub: "choku", under: false};
    if (window.OK1124){ z1124.ok = OK1124.def(); OK1124.zaFix(z1124); }   /* CAD-1124：新しく置く置き床には、組み方（家で最後に決めた物・無ければ 垂木ころがし）が入る */
    return z1124;
  }
  function stdDet138(kind){
    if (kind === "za") return stdZa138("oki");
    if (kind === "flComp") return {mat: "comp", paint: "uv"};
    if (kind === "flCF") return {cf: "home"};
    if (kind === "flMuku") return {t: 15, sp: "nara", fin: "none", color: "clear"};
    if (kind === "flDoma") return {doma: "mortar"};
    if (kind === "tatami") return {tat: "hon"};
    return {};
  }
  function armFk138(kind, det){
    if (kind === "za") return det.m === "age" ? "flAge" : det.m === "pura" ? "flPura" : "flOki";
    if (kind === "flMuku30") return "flMuku";
    return kind;
  }
  function kindName138(kind, det){
    if (kind === "za") return det.m === "age" ? "小上がり" : det.m === "pura" ? "プラ束" : "置き床（座上げ）";
    if (kind === "tatami") return "畳";
    return ((HB.__FLN || {})[kind] || kind).replace(/15ミリ|30ミリ/, "").trim() || kind;
  }
  function detSummary138(kind, det){
    return qs138(kind, det).map(function(q){ return q.t.replace("（FLから）", "") + "：" + (q.btn || optLabel(q.o, det[q.k])); }).join("・");
  }

  /* ---------- レコードの表示名 ---------- */
  function recLabel138(r){
    if (r.za && r.det){
      var d = r.det, mn = d.m === "age" ? "小上がり" : d.m === "pura" ? "プラ束" : "置き床";
      return mn + "／FL+" + (d.h || r.h || 0) + "・" + finLabel(d.fin) + (d.under === false ? "・下は引かない" : "");
    }
    if (r.det){
      if (r.fk === "flMuku") return "床 無垢板" + (r.det.t || 15) + "mm";
      if (r.fk === "flCF") return "床 クッションフロア";   /* CAD-837：CF とクッションフロアの2つの呼び方を1つに */
      if (r.fk === "flComp") return "床 フローリング";
      if (r.fk === "flDoma") return "床 土間";
      if (!r.fk) return "畳";
    }
    return null;
  }
  function noFl837(t){ return String(t).replace(/^床\s+/, ""); }   /* CAD-837：翔伍「ここ床いる？」→ 床のタブの一覧では「床 」を付けない */
  function recTitle138(r){
    var lab = recLabel138(r);
    if (lab) return lab;
    if (r.fk) return r.fk === "flAge" && HB.__ageLabel ? HB.__ageLabel(r) : "床 " + ((HB.__FLN || {})[r.fk] || r.fk);
    return "畳 " + fmt(tatCount(r), 1) + "帖";
  }
  function recSummary138(r){
    if (r.za && r.det) return detSummary138("za", r.det);
    if (r.det) return detSummary138(r.fk || "tatami", r.det) + (!r.fk ? "・状態：" + TST[r.st || "new"][0] : "");   // CAD-191: 畳は状態も要約に出す
    if (r.fk === "flAge") return "高さ：" + (r.h || 300) + "mm・上の仕上げ：" + (r.fin === "flComp" ? "フローリング" : r.fin === "flMuku" ? "無垢板" : r.fin === "flCF" ? "クッションフロア" : "畳");
    return "";
  }

  /* ---------- 見積：従来経路に乗せる価格キー ---------- */
  function mainKey138(r){
    var d = r.det; if (!d) return null;
    if (r.za){
      if (d.m === "oki") return (window.OK1124 && OK1124.zaOn(d)) ? null : d.okiT === "std" ? "flOki" : null;   /* CAD-1124：組み方のある置き床は myRows138 で束・根太・合板を数える（㎡単価の行は出さない） */
      if (d.m === "age") return d.fin === "tatami" ? "flAge" : null;
      return null;
    }
    if (r.fk === "flComp") return d.mat === "hikiban" ? "flSheet" : (d.paint === "uv" ? "flComp" : null);
    if (r.fk === "flCF") return (!d.cf || d.cf === "home") ? "flCF" : null;
    if (r.fk === "flMuku") return d.t === 30 ? "flMuku30" : d.t === 12 ? null : "flMuku";
    if (r.fk === "flDoma") return (!d.doma || d.doma === "mortar" || d.doma === "brush") ? "flDoma" : null;
    return null;
  }
  var _fr138 = HB.__floorRows;
  HB.__floorRows = function(floorFin){
    HB.__flFin138 = floorFin;
    if (typeof _fr138 !== "function" || typeof S === "undefined" || !S) return;
    var all = S.tatami || [], keep = [], swap = [];
    all.forEach(function(r){
      if (!r.za && !r.det){ keep.push(r); return; }
      var k = mainKey138(r);
      if (k){ r.__fk138 = r.fk; r.fk = k; swap.push(r); keep.push(r); }
    });
    var saveT = S.tatami; S.tatami = keep;
    try { _fr138(floorFin); }
    finally { S.tatami = saveT; swap.forEach(function(r){ r.fk = r.__fk138; delete r.__fk138; }); }
  };

  /* ---------- 見積：派生分・座上げの行 ---------- */
  function myRows138(work){
    var FF = HB.__flFin138;
    var G1124 = null; try { G1124 = window.OK1124 && HB.__okA1124 ? OK1124.zaGroups(S.tatami || []) : null; } catch(e){}   /* CAD-1124：組み方のある置き床は、となり合う同じ中身の記録（L字の部屋など）を1つにまとめて数える */
    (S.tatami || []).forEach(function(r){
      var g1124 = G1124 && r.za && r.det ? G1124.get(r) : null;
      if (g1124 && !g1124.lead) return;
      var A = g1124 ? g1124.g.a : area138(r); if (A <= 0.05) return;
      var d = r.det; if (!d) return;
      if (r.za){
        var cmp1124 = !!g1124;   /* CAD-1124：組み方で数える置き床 */
        if (cmp1124) OK1124.rows(d.ok, {a: A, per: g1124.g.per, w: g1124.g.w, h: g1124.g.h, pre: "", za: true, fh: +d.h || 0, fk: d.fin || ""}, HB.__okA1124);   /* CAD-1130：fh・fk＝床の高さと仕上げ（合う型の束） */
        if (d.m === "oki" && d.okiT && d.okiT !== "std") work(OKIKEY[d.okiT], "座上げ 置き床（" + optLabel(OKIT, d.okiT) + "タイプ）", A, "㎡");
        if (d.m === "age" && d.fin !== "tatami") work("flAgeBase", "小上がり 下地・框（仕上げは別）", A, "㎡");
        if (d.m === "pura"){
          work("puraTsuka", "プラ束", Math.ceil(A * 1.33), "本");
          work("puraObiki", "プラ束工法 大引き 105×105", Math.round(A / 0.91 * 10) / 10, "m");
          work("puraNeta", "プラ束工法 根太", Math.round(A / 0.455 * 10) / 10, "m");
          work("puraBan", "プラ束工法 床合板 24mm", A, "㎡");
        }
        if (d.fin === "flCF"){
          if (d.cf && d.cf !== "home") work(CFKEY[d.cf], "座上げ CF " + CFROWN[d.cf], A, "㎡");
          else if (FF) FF(A, "座上げ ", "flCF");
          if (!cmp1124) work("flZaBase9", "座上げ CF下地 床用合板9mm", A, "㎡");   /* CAD-1124：組み方のある置き床は、板を組み方で数える（二重にしない） */
        } else if (d.fin === "flComp"){
          if (FF) FF(A, "座上げ ", "flComp");
          if (d.flsub === "sute" && !cmp1124) work("flSute", "座上げ 捨て張り合板 12mm", A, "㎡");
        } else if (d.fin === "carpet"){
          work("flCarpet", "座上げ カーペット", A, "㎡");
        } else if ((d.fin === "floorFin" || d.fin === "flCarpet" || d.fin === "flMuku") && FF){
          FF(A, "座上げ ", d.fin);   /* CAD-1124：［床］ボタンの置き床・小上がりで選べる フロアタイル・タイルカーペット・無垢板（無垢板は今まで見積に入っていなかった） */
        } else if (d.fin === "tatami" && d.m !== "age"){
          work("tatHonJ", "座上げ 畳", Math.round((g1124 ? g1124.g.recs.reduce(function(s, q){ return s + tatCount(q); }, 0) : tatCount(r)) * 10) / 10, "帖");
        }
        if (d.under === false && FF){
          var mt = S.flType;
          if (FTN_KEYS.indexOf(mt) < 0 || mt === "flSheet") mt = "floorFin";
          FF(A, "座上げ下 ", mt);
        }
        return;
      }
      if (r.fk === "flComp"){
        if (d.mat !== "hikiban" && d.paint && d.paint !== "uv") work("flCompO", "床 フローリング（" + (d.paint === "oil" ? "オイル仕上げ" : "無塗装") + "）", A, "㎡");
      } else if (r.fk === "flCF"){
        if (d.cf && d.cf !== "home") work(CFKEY[d.cf], "床 CF " + CFROWN[d.cf], A, "㎡");
      } else if (r.fk === "flMuku"){
        if (d.t === 12) work("flMuku12", "床 無垢板12mm", A, "㎡");
        if (d.fin === "urethane" || d.fin === "uv" || d.fin === "color") work("flMukuFin", "無垢フローリング 塗装仕上げ", A, "㎡");
        else if (d.fin === "oil" || d.fin === "wax") work("flMukuOil", "無垢フローリング オイル・ワックス仕上げ", A, "㎡");
      } else if (r.fk === "flDoma"){
        if (d.doma && DOMAKEY[d.doma]) work(DOMAKEY[d.doma], "床 土間 " + optLabel(DOMA, d.doma), A, "㎡");
      }
    });
  }
  var _tr138 = HB.__trimRows;
  HB.__trimRows = function(work){
    if (typeof _tr138 === "function") _tr138(work);
    try { myRows138(work); } catch(e){ console.warn(e); }
  };

  /* ---------- 配置したレコードへ det を付ける（保存の直前に、新しく置かれた物だけ） ---------- */
  var seen138 = new WeakSet();
  var pend138 = null;
  function markSeen138(){ try { (S.tatami || []).forEach(function(r){ seen138.add(r); }); } catch(e){} }
  markSeen138();
  function syncZaRecord138(r){
    if (!r.za || !r.det) return;
    r.h = r.det.h;
    if (r.det.m === "oki"){ if (r.det.fin && r.det.fin !== "none") r.fin = r.det.fin; else delete r.fin; }   /* CAD-1124：［床］から置いた置き床は図面が r.fin を見る。決め直した上の仕上げを図面にも出す */
    if (r.det.m === "age") r.fin = (r.det.fin === "flComp" || r.det.fin === "flCF" || r.det.fin === "tatami") ? r.det.fin : "flCF";
  }
  function applyDet138(r, kind, det){
    var d = JSON.parse(JSON.stringify(det));
    if (kind === "za"){ r.za = 1; r.det = d; syncZaRecord138(r); }
    else { r.det = d; if (kind === "flMuku") r.fk = "flMuku"; }
    seen138.add(r);
  }
  function pendMatch138(r){
    var k = pend138.kind, d = pend138.det;
    if (k === "za") return r.fk === armFk138("za", d);
    if (k === "flMuku") return r.fk === "flMuku" || r.fk === "flMuku30";
    if (k === "tatami") return !r.fk;
    return r.fk === k;
  }
  /* CAD-141: det は「置いた瞬間に、置いたそのレコードへ直接」付ける形に統一。
     旧 attachPend138（save のたびに WeakSet に無い＝新しいと見なして一斉に付ける）は
     廃止。戻る（JSON復元）・現場の切替・重ね置きの分割で既存レコードが別オブジェクトに
     作り直されると、既存の床まで置き待ちの det に書き換わった（検査1110 指摘1）。
     本体側の pushFloor が、新しいレコードを作るたびに下の受け口を呼ぶ。 */
  HB.__detNow141 = function(r){
    /* CAD-1124：［床］ボタン・［仕上げ］などから置いた置き床（flOki）にも、座上げの記録（det）と組み方（ok）を付ける。
       今までは記録に中身が無く、見積は「床 置き床 ㎡単価」だけで、上の仕上げも入っていなかった。下の床は今まで通り数えない（under＝引く）。
       すでに置いてある置き床（det なし）は、今までの計算のまま */
    if (!pend138 && r && r.fk === "flOki" && !r.det && window.OK1124){ try { var z1124 = stdZa138("oki"); z1124.under = true; if (r.h) z1124.h = r.h; if (r.fin) z1124.fin = r.fin; applyDet138(r, "za", z1124); } catch(e){} return; }
    if (!pend138 || !r) return;
    try { if (pendMatch138(r)) applyDet138(r, pend138.kind, pend138.det); } catch(e){}
  };
  /* 旧 save ラッパー（別名 _save138・後段で markSeen138）は段階1で blk02 の統合 save へ畳み込み済み（後段として取り込み）。
     markSeen138 はこの IIFE の局所関数のため、統合 save から呼べるよう HB へ出す（次の1行。window ミラーの94種には含めない HB 内部専用の口）。 */
  HB.__markSeen138 = markSeen138;

  /* ---------- 床の選択（CAD-168で簡素化：選んだらそのまま決まる） ----------
     本人の決定（2026-11-11）：床の派生は「選べるだけでいい、ごちゃごちゃしすぎる」。
     ・床チップは押した瞬間に標準の内容で決まる。二段構え（決定／さらにこだわる）と
       質問の段は床から外した。
     ・座上げだけ、工法（置き床／小上がり／プラ束）と上の仕上げの2つを選ぶ小さな
       選択欄を出す。仕上げを選んだ時点で決まる。高さ・タイプ・CFの種類・張り方・
       「下の床を引くか」等の追加の質問は配置では出さない（仕様画面の決め直しには
       今まで通り全部ある）。 */
  var br138 = null;
  /* ---------- CAD-173: 囲みの床は「選ぶ→寸法→決定」に戻す ----------
     本人の実機報告（2026-11-11）：囲んで範囲を決める物（土間など）を描いた後、
     幅や奥行きを数字で入れられる画面が出なくなった。CAD-168 の即決化で、
     囲みバーの床チップを押した瞬間に適用され、囲みの寸法入力の段ごと
     閉じてしまっていた（CAD-167 までは「決定」を押すまで寸法行が残っていた）。
     直し：囲みバーの床チップは「選び」までにして、寸法入力（幅・奥行・左から・
     上から）を使えるまま残し、バーの「決定」で初めて適用する。部屋タップの
     即決とパネル側の即決（CAD-168 の本人の決定）は無変更。 */
  var pendEncl173 = null;
  function pendEnclOk173(){
    return !!(pendEncl173 && typeof encl !== "undefined" && encl && encl.r && pendEncl173.forEncl === encl);
  }
  function setPendEncl173(chipFk, kind, det){
    if (typeof encl === "undefined" || !encl || !encl.r){ toast("先に範囲を囲んでください"); return; }
    pendEncl173 = {chipFk: chipFk, kind: kind, det: JSON.parse(JSON.stringify(det)), forEncl: encl};
    drawEnclBar();
    toast(kindName138(kind, det) + " を選びました。幅・奥行きは数字で直せます。よければ「決定」");
  }
  /* CAD-174: パネルで先に仕上げを選んでから指で囲んだ時（CAD-158 の flInk 経路）は、
     囲みが閉じた時点で即適用せず、囲みの寸法入力の段へ先に選んだ内容を引き継ぐ
     （本人の実機報告 2026-11-11「土間置いた後寸法がかえれなくなってる」。
     CAD-173 の復活は「なぞってからバーで選ぶ順」だけだった）。
     選びは保留（pendEncl173）へ移し、構え（__floorArm・pend138）はここで落とす
     （二重に持つと、決定前に部屋タップ等で即適用される事故が起きるため）。
     CAD-158 側が囲み（encl）を開いた後に呼ぶ。成功したら true。 */
  /* CAD-384: 床の構えの保留（決めた内容 pend138 と、座上げの選択欄 br138）を
     落とす。何か落としたら true。道具の持ち替えで床の構えを落とす時
     （HB.__floorOff384）から呼ばれる。 */
  HB.__floorPendOff384 = function(){ var had = !!pend138 || !!br138; pend138 = null; if (br138) closeBar138(); return had; };
  HB.__pendOk173 = pendEnclOk173;   /* CAD-519：enclApply の門番（先に選んだ床の保留が生きているか）から使う */
  HB.__enclArmPend174 = function(){
    var fk = HB.__floorArm; if (!fk) return false;
    var kind, det, chipFk;
    if (pend138){ kind = pend138.kind; det = JSON.parse(JSON.stringify(pend138.det)); chipFk = kind === "za" ? "za" : (HB.__flBlinkChip140 || kind); }
    else if (fk === "flOki" || fk === "flAge" || fk === "flPura"){ kind = "za"; det = stdZa138(fk === "flAge" ? "age" : fk === "flPura" ? "pura" : "oki"); chipFk = "za"; }
    else if (HB.__flBlinkChip140 === "flMuku30"){ kind = "flMuku"; det = stdDet138("flMuku"); det.t = 30; chipFk = "flMuku30"; }
    else { kind = fk; det = stdDet138(kind); chipFk = HB.__flBlinkChip140 || kind; }
    pend138 = null; HB.__floorArm = null; HB.__zaActive138 = false; HB.__flBlinkChip140 = null;
    setPendEncl173(chipFk, kind, det);
    return pendEnclOk173();
  };
  function closeBar138(){
    br138 = null;
    renderBar138();
  }
  function barHost138(){
    if (!br138) return null;
    return br138.mode === "encl" ? $("enclBranch") : $("flBranch");
  }
  function zaFins138(m, d1124){
    if (m === "oki" && d1124 && window.OK1124 && OK1124.zaOn(d1124) && d1124.ok.ts === "oa") return [["flCarpet", "タイルカーペット"], ["none", "仕上げなし"]];   /* CAD-1124：OAフロアの上 */
    return m === "age" ? [["tatami", "畳"], ["flComp", "フローリング"], ["flCF", "クッションフロア"], ["carpet", "カーペット"]]
      : m === "pura" ? [["flComp", "フローリング"], ["flCF", "クッションフロア"], ["carpet", "カーペット"], ["tatami", "畳"]]
      : [["none", "仕上げなし"], ["flComp", "フローリング"], ["flCF", "クッションフロア"], ["carpet", "カーペット"], ["tatami", "畳"]];
  }
  function openZa138(mode){
    pend138 = null;
    br138 = {mode: mode, kind: "za", det: stdZa138("oki")};
    renderBar138();
  }
  function renderBar138(){
    ["flBranch", "enclBranch"].forEach(function(id){
      var el = $(id); if (!el) return;
      if (!br138 || (id === "flBranch") !== (br138.mode === "panel")){ el.innerHTML = ""; el.style.display = "none"; }
    });
    var host = barHost138(); if (!host) return;
    var d = br138.det;
    var h = "<div style='font-weight:700;font-size:14px'>座上げ <small style='font-weight:400;color:#555'>工法と上の仕上げを選ぶと決まります</small></div>"
      + "<p class='hint' style='margin:6px 0 4px'>工法</p>"
      + "<div style='display:flex;flex-wrap:wrap;gap:6px'>"
      + [["oki", "置き床"], ["age", "小上がり"], ["pura", "プラ束"]].map(function(op){
          return "<button type='button' data-zm='" + op[0] + "' aria-pressed='" + (d.m === op[0]) + "' style='flex:1 1 30%;min-height:44px'>" + op[1] + "</button>";
        }).join("")
      + "</div>"
      + (d.m === "oki" && window.OK1124 && d.ok ? "<p class='hint' style='margin:8px 0 4px'>組み方</p><button type='button' data-zok1124='1' style='width:100%;min-height:44px;text-align:left;padding:4px 10px'>" + OK1124.short(d.ok) + "　▸</button>" : "")   /* CAD-1124 */
      + "<p class='hint' style='margin:8px 0 4px'>上の仕上げ</p>"
      + "<div style='display:flex;flex-wrap:wrap;gap:6px'>"
      + zaFins138(d.m, d).map(function(op){
          return "<button type='button' data-zf='" + op[0] + "' aria-pressed='" + (d.fin === op[0]) + "' style='flex:1 1 30%;min-height:44px'>" + op[1] + "</button>";
        }).join("")
      + "</div>"
      + "<p class='hint' style='margin:6px 0 0'>高さなどは、あとから「仕様」の画面で決め直せます。</p>"
      + "<div style='display:flex;gap:6px;margin-top:8px'>"
      + "<button type='button' data-zcan='1' class='btn sub' style='flex:0 0 auto'>×</button></div>";
    host.innerHTML = h;
    host.style.display = "block";
    host.querySelectorAll("[data-zm]").forEach(function(b){
      b.onclick = function(){ br138.det = stdZa138(b.dataset.zm); renderBar138(); };
    });
    host.querySelectorAll("[data-zf]").forEach(function(b){
      b.onclick = function(){
        br138.det.fin = b.dataset.zf;
        /* CAD-173: 囲み側の座上げは、仕上げを選んでも即適用せず「決定」待ちに
           する（囲みの寸法入力の段を残すため）。パネル側は CAD-168 の即決のまま。 */
        if (br138.mode === "encl"){ var d173 = JSON.parse(JSON.stringify(br138.det)); closeBar138(); setPendEncl173("za", "za", d173); return; }
        decideNow138(br138.mode, "za", br138.det);
      };
    });
    var bo1124 = host.querySelector("[data-zok1124]");   /* CAD-1124：組み方を決める画面へ */
    if (bo1124) bo1124.onclick = function(){ OK1124.zaOpen(br138.det, {title: "これから置く置き床", noH: true}, function(){ if (br138) renderBar138(); }); };
    var bc = host.querySelector("[data-zcan]");
    if (bc) bc.onclick = function(){ closeBar138(); };
  }
  function decideNow138(mode, kind, det){
    if (mode === "encl"){
      if (typeof encl === "undefined" || !encl || !encl.r){ toast("先に範囲を囲んでください"); renderBar138(); return; }
      var fk = armFk138(kind, det);
      var r0 = (!encl.edit && encl.raw) ? encl.raw : encl.r, rect = {x0: r0.x0, y0: r0.y0, x1: r0.x1, y1: r0.y1};
      pushUndo();
      var oldRec212 = null;
      if (encl.edit){ var arr = encl.edit.kind === "t" ? S.tatami : S.zones; if (arr){ oldRec212 = arr[encl.edit.i] || null; arr.splice(encl.edit.i, 1); } }
      HB.__pushFloor(rect, fk);
      var rec = (S.tatami || [])[(S.tatami || []).length - 1];
      if (rec) applyDet138(rec, kind, det);
      if (oldRec212 && typeof restoreFloorVacated212 === "function") restoreFloorVacated212(oldRec212, rect);   /* CAD-212: 小さくして空いた分を、隣の床レコードへ戻す */
      var nm = kindName138(kind, det);
      closeBar138();
      enclFinish("床 " + nm + " " + fmt((rect.x1 - rect.x0) * (rect.y1 - rect.y0) / 1e6, 1) + "㎡");
      return;
    }
    pend138 = {kind: kind, det: JSON.parse(JSON.stringify(det))};
    HB.__floorArm = armFk138(kind, det);
    HB.__flBlinkChip140 = kind === "za" ? "za" : (kind === "flMuku" && det.t === 30) ? "flMuku30" : kind;
    HB.__zaActive138 = kind === "za";
    closeBar138();
    toast("部屋をタップ／一部は指で囲む");
  }
  function pickFloor138(mode, fk){
    if (mode === "encl") pend138 = null;
    var kind = fk, det;
    if (fk === "flMuku30"){ kind = "flMuku"; det = stdDet138("flMuku"); det.t = 30; }
    else det = stdDet138(kind);
    decideNow138(mode, kind, det);
  }

  /* チップのタップで決める（CAD-168：押した瞬間に標準の内容で決定。
     座上げだけ選択欄を開く。「やめる」（fk 空）は従来通り元の解除に流す） */
  document.addEventListener("click", function(e){
    var t = e.target;
    if (!t || !t.closest) return;
    if (document.body && document.body.classList && document.body.classList.contains("nbtutRun")) return;
    var b1 = t.closest("#floorPanel [data-flk]");
    if (b1){
      var fk = b1.dataset.flk;
      if (fk){ e.preventDefault(); e.stopImmediatePropagation(); if (fk === "za") openZa138("panel"); else pickFloor138("panel", fk); return; }
      pend138 = null; HB.__zaActive138 = false; closeBar138();
      return;
    }
    var b2 = t.closest("#enclBar [data-eflk]");
    if (b2){
      /* 囲み側の床チップ（CAD-173 で変更）：押した瞬間の適用はやめ、「選び」までに
         する。寸法入力（幅・奥行・左から・上から）を直してから、バーの「決定」で
         適用する。座上げは選択欄を開く（仕上げを選んだら同じく「決定」待ち）。 */
      var efk = b2.dataset.eflk;
      e.preventDefault(); e.stopImmediatePropagation();
      if (efk){
        if (efk === "za") openZa138("encl");
        else if (typeof encl !== "undefined" && encl && encl.r){
          var kind173 = efk, det173;
          if (efk === "flMuku30"){ kind173 = "flMuku"; det173 = stdDet138("flMuku"); det173.t = 30; }
          else det173 = stdDet138(kind173);
          setPendEncl173(efk, kind173, det173);
        }
        else pickFloor138("encl", efk);
      }
      return;
    }
    /* CAD-173: 「決定」（新規は ecOkN、編集時は ecOk）に、選ばれている床があれば
       それを適用する。床が選ばれていなければ元の動きに任せる（何もしない）。
       種類チップ（data-et）を押し直したら、床の選びは取り消す
       （ゾーンとして決める方へ切り替えたとみなす）。 */
    var okB173 = t.closest ? t.closest("#ecOkN, #ecOk") : null;
    if (okB173 && HB.__pendOkAt384 && Date.now() - HB.__pendOkAt384 < 900) return;   /* CAD-384: pointerup で適用済みの同じタップ */
    if (okB173 && okB173.closest && okB173.closest("#enclBar") && pendEnclOk173()){
      e.preventDefault(); e.stopImmediatePropagation();
      var p173 = pendEncl173; pendEncl173 = null;
      decideNow138("encl", p173.kind, p173.det);
      return;
    }
    if (t.closest("#enclBar [data-et]")) pendEncl173 = null;
  }, true);

  /* CAD-384: 「決定」の実タップは CAD-157 が pointerup で本来の onclick
     （enclApply）へ直結するため、click の横取りだけでは選んだ床が適用されず
     部屋ができてしまう。捕捉の pointerup で保留があれば先に適用する。 */
  document.addEventListener("pointerup", function(e){
    if (!e || e.pointerType === "mouse") return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (document.body && document.body.classList && document.body.classList.contains("nbtutRun")) return;
    var okB = t.closest("#ecOkN, #ecOk");
    if (okB && okB.closest && okB.closest("#enclBar") && pendEnclOk173()){
      e.preventDefault(); e.stopImmediatePropagation();
      var p384 = pendEncl173; pendEncl173 = null;
      HB.__pendOkAt384 = Date.now();
      decideNow138("encl", p384.kind, p384.det);
    }
  }, true);

  /* 間取りのパネル：置き床・小上がりのチップを「座上げ」1つにまとめる */
  function initPanel138(){
    var panel = $("floorPanel"); if (!panel) return false;
    var ok = panel.querySelector('[data-flk="flOki"]');
    if (ok){ ok.dataset.flk = "za"; ok.textContent = "座上げ"; }
    var ag = panel.querySelector('[data-flk="flAge"]');
    if (ag) ag.remove();
    if (!$("flBranch")){
      var d = document.createElement("div");
      d.id = "flBranch";
      d.style.cssText = "display:none;margin:6px 0;padding:8px;border:1.5px solid #B9C9DC;border-radius:8px;background:#fff";
      panel.insertAdjacentElement("afterend", d);
    }
    return true;
  }
  var iv138 = setInterval(function(){ if (initPanel138()) clearInterval(iv138); }, 300);
  setTimeout(function(){ clearInterval(iv138); }, 15000);

  /* 囲みのバー：チップのまとめ＋枝分かれバーの置き場 */
  /* 旧 drawEnclBar ラッパー（別名 _deb138・後段でチップのまとめ＋枝分かれバーの置き場＋選びの印）は段階1で
     blk02 の統合 drawEnclBar へ畳み込み済み（後段として取り込み）。実体はこの IIFE の局所（$・renderBar138・
     pendEncl173 等）を使うため、統合側が HB 経由で呼べる様に登録だけ残す（registry の94種には含めない
     HB 内部専用の口）。 */
  HB.__debPost66 = function(){
      try {
        var bar = $("enclBar");
        if (bar){
          var ok = bar.querySelector('[data-eflk="flOki"]');
          if (ok){ ok.dataset.eflk = "za"; ok.textContent = "座上げ"; }
          var ag = bar.querySelector('[data-eflk="flAge"]');
          if (ag) ag.remove();
          if (!$("enclBranch")){
            var d = document.createElement("div");
            d.id = "enclBranch";
            d.style.cssText = "display:none;margin-top:6px;padding:8px;border:1.5px solid #B9C9DC;border-radius:8px;background:#fff";
            bar.appendChild(d);
          }
          renderBar138();
          /* CAD-173: 囲みの床が選ばれている間は、そのチップに枠を付け、「決定」に
             床の名前を出す（寸法入力の段が生きていて、決定で床になる事の印）。
             囲みが閉じた・作り直された場合は、選びを取り消す。 */
          try {
            if (pendEnclOk173()){
              var chip173 = bar.querySelector('[data-eflk="' + pendEncl173.chipFk + '"]');
              if (chip173) chip173.style.outline = "3px solid #2563B0";
              var ok173 = bar.querySelector("#ecOkN") || bar.querySelector("#ecOk");
              if (ok173) ok173.textContent = "OK（床：" + kindName138(pendEncl173.kind, pendEncl173.det) + "）";
            } else if (pendEncl173 && (typeof encl === "undefined" || pendEncl173.forEncl !== encl)){
              pendEncl173 = null;
            }
          } catch(e){}
        }
      } catch(e){}
  };

  /* 図面の表示：座上げと無垢の詳細を出す */
  try {
    /* 旧 tatSvg ラッパー（別名 _tv138・座上げ／無垢なら自前描画の分岐置き換え）は段階1で blk02 の
       統合 tatSvg へ畳み込み済み（分岐として取り込み。blk50 の分岐より先に判定する元の順序のまま）。
       実体はこの IIFE の局所（area138・recLabel138・finLabel・optLabel・SP・MFIN）を使うため、
       統合側が HB 経由で呼べる様に登録だけ残す（対象外は null を返して委ねる。
       registry の94種には含めない HB 内部専用の口）。 */
    HB.__tatBranch66 = function(r, P){
      if (r && (r.za || (r.det && r.fk === "flMuku"))){
        var a = P([r.x0, r.y0]), b = P([r.x1, r.y1]), c = P([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
        var A = area138(r);
        var col = r.za ? (r.det.m === "age" ? "#9DBE8C" : r.det.m === "pura" ? "#B8CCE4" : "#DCBE8C") : (r.det.t === 30 ? "#CE8F35" : "#DFA95E");
        var l1 = r.za ? recLabel138(r).split("・")[0] : "無垢板" + (r.det.t || 15) + "mm";
        var l2 = r.za ? finLabel(r.det.fin) : optLabel(SP, r.det.sp) + "・" + optLabel(MFIN, r.det.fin);
        var mats66 = "";
        if (r.za && r.det && r.det.m === "age" && r.det.fin === "tatami" && typeof tatTile === "function"){
          mats66 = tatTile(r.x1 - r.x0, r.y1 - r.y0).map(function(m){ var p0 = P([r.x0 + m.x, r.y0 + m.y]), p1 = P([r.x0 + m.x + m.w, r.y0 + m.y + m.h]); return "<rect x='" + (p0[0] + 1) + "' y='" + (p0[1] + 1) + "' width='" + Math.max(0, p1[0] - p0[0] - 2) + "' height='" + Math.max(0, p1[1] - p0[1] - 2) + "' fill='" + (m.k === "f" ? "#DCE3B5" : "#D6DDAE") + "' stroke='#7E8752' stroke-width='.7'/>"; }).join("");
        }
        return "<g pointer-events='none'><rect x='" + a[0] + "' y='" + a[1] + "' width='" + (b[0] - a[0]) + "' height='" + (b[1] - a[1]) + "' fill='" + col + "' fill-opacity='.8' stroke='#8A6D2F' stroke-width='1' stroke-dasharray='5 3'/>" + mats66 + "<text x='" + c[0] + "' y='" + c[1] + "' text-anchor='middle' style='font-size:11px;font-weight:800;fill:#5B4A1F'>" + l1 + "</text><text x='" + c[0] + "' y='" + (c[1] + 13) + "' text-anchor='middle' style='font-size:9px;font-weight:700;fill:#5B4A1F'>" + l2 + " " + fmt(A, 1) + "㎡</text></g>";
      }
      return null;
    };
  } catch(e){}
  if (HB.__ageLabel){
    var _al138 = HB.__ageLabel;
    HB.__ageLabel = function(r){ if (r && r.za) return recLabel138(r); return _al138(r); };
  }
  if (HB.__FLN) HB.__FLN.flPura = "プラ束";

  /* 間取りの「置いた物」一覧：詳細ラベルに差し替える */
  /* 旧 drawToolsUI ラッパー（別名 _dt138・後段で置いた物一覧の詳細ラベル差し替え）は段階1で blk02 の統合 drawToolsUI へ畳み込み済み（後段として取り込み）。
     後段の実体はこの IIFE の局所関数 recLabel138 を使うため、統合側が HB 経由で呼べる様に登録だけ残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__dtPost66 = function(){
    try {
        var dl = $("drawnList");
        if (dl) dl.querySelectorAll("[data-et]").forEach(function(b){
          var rec = (S.tatami || [])[+b.dataset.et]; if (!rec) return;
          var lab = recLabel138(rec); if (!lab) return;
          var row = b.closest(".sprow"); if (!row) return;
          var cell = row.querySelector("div");
          if (cell) cell.innerHTML = lab + "<small>" + fmt(rec.x1 - rec.x0) + "×" + fmt(rec.y1 - rec.y0) + "</small>";
        });
    } catch(e){}
  };

  /* ---------- 仕様画面：床の範囲の一覧（決め直し） ---------- */
  function detKey183(r){
    if (!r.det) return "";
    var ks = Object.keys(r.det).sort(), o = {};
    ks.forEach(function(k){ o[k] = r.det[k]; });
    return JSON.stringify(o);
  }
  function grpKey183(r){
    if (!r.fk && !r.det) return null;
    // CAD-191: 畳は状態（新調／表替え／既存）も内容の一部なので、状態が違う畳は1行にまとめない
    return (r.za ? "za" : (r.fk || "tatami")) + "|" + detKey183(r) + (!r.fk && !r.za ? "|st:" + (r.st || "new") : "");
  }
  function restArea183(){
    try {
      if (typeof S === "undefined" || !S || S.mode !== "zo") return 0;
      var F = 1;
      try { F = (typeof roof === "function" && roof().two) ? 2 : 1; } catch(e){ F = S.floors === 2 ? 2 : 1; }
      return Math.max(0, areaMM() / 1e6 * F - tatArea() - zoneFinCut());   // CAD-192: 土間・浴室ゾーンの足元も引く（見積の calc00 と一致させる）
    } catch(e){ return 0; }
  }
  /* CAD-275: フローリングの色（家全体で1色・S.flColor）。CAD-304: 標準は明るい（ホワイトオーク）。旧データに無い場合は標準（明るい）扱い */
  function flcExp(){ try { return localStorage.getItem("exp259") === "1"; } catch(e){ return false; } }   /* 「本職こだわり」の時だけ床の色味を出す（Claudeパッチ 2026-11-18・CAD-536で実施） */
  function flc275(){ var c = S.flColor; return (c === "dark" || c === "natural") ? c : "light"; }
  function flcChips275(){
    return [["light", "ホワイトオーク"], ["natural", "グレージュ"], ["dark", "ウォールナット"]].map(function(x){
      return "<button type='button' data-flc275='" + x[0] + "' aria-pressed='" + (flc275() === x[0]) + "'>" + x[1] + "</button>";
    }).join("");
  }
  function bindFlc275(root){
    if (!root) return;
    root.querySelectorAll("[data-flc275]").forEach(function(b){
      b.onclick = function(){
        S.flColor = b.dataset.flc275; save();
        try { drawEst(); } catch(e){}
        try { specList138(); } catch(e){}
        var mb = $("mbox");
        if (!$("modal").hidden && mb && mb.querySelector("#rsOk")) restSheet183();
      };
    });
  }
  function restSheet183(){
    var FT = [["flComp", "フローリング"], ["floorFin", "フロアタイル"], ["flCF", "CF"], ["flMuku", "無垢板15mm"], ["flMuku30", "無垢板30mm"]];
    var cur = S.flType || "floorFin"; if (cur === "flSheet") cur = "flComp";
    var ra = restArea183();
    var h = "<h3>残りの床" + (ra > 0.05 ? "　" + fmt(ra, 1) + "㎡" : "") + "</h3>"
      + "<p style='margin-top:0;font-size:12.5px;color:var(--sub);line-height:1.5'>間取りで指定していない分の床は、この仕上げで自動で計算します（見積に反映します）</p>"
      + "<div class='seg' style='flex-wrap:wrap'>" + FT.map(function(x){ return "<button type='button' data-rfk='" + x[0] + "' aria-pressed='" + (cur === x[0]) + "'>" + x[1] + "</button>"; }).join("") + "</div>"
      /* CAD-311: 色チップ廃止（同上） */
      + "<div class='row'><button class='btn pri' id='rsOk' type='button'>OK</button></div>";
    $("mbox").innerHTML = h;
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-rfk]").forEach(function(b){
      b.onclick = function(){ S.flType = b.dataset.rfk; save(); try { drawEst(); } catch(e){} restSheet183(); try { specList138(); } catch(e){} };
    });
    $("rsOk").onclick = function(){ $("modal").hidden = true; try { drawSpec(); } catch(e){} };
    bindFlc275($("mbox"));
  }
  function grpSheet183(idxs){
    var rs = idxs.map(function(i){ return S.tatami[i]; }).filter(Boolean);
    if (!rs.length) return;
    if (rs.length === 1){ tatSheet(S.tatami.indexOf(rs[0])); return; }
    var r0 = rs[0], kind = r0.za ? "za" : (r0.fk || "tatami");
    var totA = rs.reduce(function(a, r){ return a + area138(r); }, 0);
    var h = "<h3>" + recTitle138(r0) + "　" + fmt(totA, 1) + "㎡（" + rs.length + "か所ぶん）</h3>"
      + "<p class='hint' style='margin-top:0'>同じ仕上げ・同じ内容なので、まとめて決め直します（見積に反映します）</p>";
    if (r0.det){
      var qs = qs138(kind, r0.det);
      qs.forEach(function(q, qi){
        if (q.btn){ h += "<p class='hint' style='margin:10px 0 4px'>" + q.t + "</p><button type='button' class='btn sub' data-gq='" + qi + "' data-gv='0' style='width:100%;min-height:46px;text-align:left;padding:4px 12px;line-height:1.3'>" + q.btn + "　▸</button>"; return; }   /* CAD-1124 */
        h += "<p class='hint' style='margin:10px 0 4px'>" + q.t + "</p><div class='seg' style='flex-wrap:wrap'>"
          + q.o.map(function(op, oi){ return "<button type='button' data-gq='" + qi + "' data-gv='" + oi + "' aria-pressed='" + (String(r0.det[q.k]) === String(op[0])) + "'" + (q.wide ? " style='flex:1 1 30%'" : "") + ">" + op[1] + "</button>"; }).join("")
          + (q.num ? "<button type='button' data-gnum='" + qi + "'>数値で入力</button>" : "") + "</div>";
      });
      if (kind === "tatami"){   // CAD-191: 合算した畳も、状態はまとめて変えられるようにする
        h += "<p class='hint' style='margin:10px 0 4px'>状態</p><div class='seg' style='flex-wrap:wrap'>"
          + [["new", "新調"], ["omote", "表替え"], ["keep", "既存"]].map(function(x){ return "<button type='button' data-gst191='" + x[0] + "' aria-pressed='" + ((r0.st || "new") === x[0]) + "'>" + x[1] + "</button>"; }).join("") + "</div>";
      }
    } else {
      var FLKS = ["flComp", "floorFin", "flCF", "flMuku", "flMuku30", "flDoma", "flOki", "flAge", "tatami"];
      h += "<div class='seg' style='flex-wrap:wrap'>" + FLKS.map(function(fk){ return "<button type='button' data-gfk='" + fk + "' aria-pressed='" + (r0.fk === fk || (!r0.fk && fk === "tatami")) + "'>" + ((HB.__FLN || {})[fk] || fk) + "</button>"; }).join("") + "</div>";
      if (r0.fk === "flAge") h += "<p class='hint' style='margin:10px 0 4px'>高さ</p><div class='seg' style='flex-wrap:wrap'>" + [150, 200, 250, 300, 350, 400, 450].map(function(v){ return "<button type='button' data-gageh='" + v + "' aria-pressed='" + ((r0.h || 300) === v) + "'>FL+" + v + "</button>"; }).join("") + "</div>";
    }
    h += "<div class='row'><button class='btn sub' id='gsDel' type='button' style='color:var(--ng)'>この床を全部消す</button><button class='btn pri' id='gsOk' type='button'>OK</button></div>";
    $("mbox").innerHTML = h;
    $("modal").hidden = false;
    var cur = function(){ return idxs.map(function(i){ return S.tatami[i]; }).filter(Boolean); };
    $("mbox").querySelectorAll("[data-gq]").forEach(function(b){
      b.onclick = function(){
        var c0 = cur(); if (!c0.length) return;
        var q = qs138(kind, c0[0].det)[+b.dataset.gq]; if (!q) return;
        var v = q.o[+b.dataset.gv][0];
        if (q.k === "okp" && window.OK1124){   /* CAD-1124：置き床の組み方（まとめて）。細かく決めた物は、同じ仲間ぜんぶに入れる */
          if (v === "c"){ $("modal").hidden = true; OK1124.zaOpen(c0[0].det, (function(){ var g = null; try { g = OK1124.zaGroups(c0).get(c0[0]); } catch(e){} return g && g.g.recs.length === c0.length ? {title: recTitle138(c0[0]), area: g.g.a, per: g.g.per, w: g.g.w, hh: g.g.h} : {title: recTitle138(c0[0]), area: c0.reduce(function(a, r){ return a + area138(r); }, 0)}; })(), function(o){ c0.forEach(function(r, n){ if (n){ r.det.ok = JSON.parse(JSON.stringify(o)); OK1124.zaFix(r.det); } syncZaRecord138(r); }); save(); drawPlan(); }, pushUndo); var tg1124 = setInterval(function(){ if (!document.getElementById("ok1124s")){ clearInterval(tg1124); grpSheet183(idxs); } }, 150); return; }
          pushUndo(); c0.forEach(function(r){ OK1124.zaSet(r.det, v); syncZaRecord138(r); }); save(); drawPlan(); grpSheet183(idxs); return;
        }
        pushUndo();
        c0.forEach(function(r){
          if (q.k === "m"){
            var keepU = r.det.under;
            r.det = stdZa138(v); r.det.under = keepU;
            r.fk = armFk138("za", r.det); r.st = "fl:" + r.fk;
          } else r.det[q.k] = v;
          if (q.k === "fin" && window.OK1124 && OK1124.zaOn(r.det)) OK1124.zaFix(r.det);   /* CAD-1124 */
          syncZaRecord138(r);
        });
        save(); drawPlan(); grpSheet183(idxs);
      };
    });
    $("mbox").querySelectorAll("[data-gst191]").forEach(function(b){   // CAD-191: 状態をグループ全件へ
      b.onclick = function(){ pushUndo(); cur().forEach(function(r){ r.st = b.dataset.gst191; }); save(); drawPlan(); grpSheet183(idxs); };
    });
    $("mbox").querySelectorAll("[data-gnum]").forEach(function(b){
      b.onclick = function(){
        openPad({title: "高さ（mm）", value: String((cur()[0].det || {}).h || ""), done: function(v){
          var n = parseFloat(v);
          if (n > 0){ pushUndo(); cur().forEach(function(r){ r.det.h = Math.round(n); syncZaRecord138(r); }); save(); drawPlan(); grpSheet183(idxs); }
        }});
      };
    });
    $("mbox").querySelectorAll("[data-gfk]").forEach(function(b){
      b.onclick = function(){
        pushUndo();
        cur().forEach(function(r){
          if (b.dataset.gfk === "tatami"){ delete r.fk; r.st = "new"; } else { r.fk = b.dataset.gfk; r.st = "fl:" + b.dataset.gfk; }
        });
        save(); drawPlan(); grpSheet183(idxs);
      };
    });
    $("mbox").querySelectorAll("[data-gageh]").forEach(function(b){
      b.onclick = function(){ pushUndo(); cur().forEach(function(r){ r.h = +b.dataset.gageh; }); save(); drawPlan(); grpSheet183(idxs); };
    });
    $("gsOk").onclick = function(){ $("modal").hidden = true; };
    $("gsDel").onclick = function(){
      pushUndo();
      idxs.slice().sort(function(a, b){ return b - a; }).forEach(function(i){ S.tatami.splice(i, 1); });
      save(); $("modal").hidden = true; drawPlan(); try { drawSpec(); } catch(e){}
    };
  }
  /* ===== CAD-961（翔伍 12/07「残りの床とか意味がわからん」「複合フローリングとか出てきて何聞かれてるかわからん」）=====
     仕様の［床］は「この家で使う床」を材料ごとに1行（何㎡・どの部屋・商品）。部屋ごとの違いはここでは触らない（図面で部屋を押して決める）。
     ［商品を選ぶ］＝カタログの実際の商品（FL888 の色・商品の段から）。選んだ商品は、その材料の床の記録ぜんぶ（tk388）と、
     記録の無い所・部屋ごとの床（S.tk959[種類]、見積の floorFin が見る）に入る。「残りの床」→「部屋を決めていない所の床」 */
  var FKN961 = {flComp: "フローリング", floorFin: "フロアタイル", flCF: "クッションフロア", flMuku: "無垢板15mm", flMuku30: "無垢板30mm", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flDoma: "土間", flAge: "座上げ（小上がり）", flOki: "置き床"};
  var SW961 = {flComp: "#c99a68", floorFin: "#cfc8bb", flCF: "#e8e4da", flMuku: "#b98a55", flMuku30: "#a87a48", flHerring: "#b8875a", flCarpet: "#8d949b", flDoma: "#bdbdb6", flAge: "#bfc882", flOki: "#d8c7a0", tatami: "#bfc882"};
  var CATFK961 = {flComp: 1, floorFin: 1, flCF: 1, flHerring: 1};
  function fk961(fk){ return fk === "flSheet" ? "flComp" : (fk || "floorFin"); }
  function groups961(){
    var G = {}, order = [];
    var add = function(key, a, room, rec){ if (!(a > 0.01)) return; var g = G[key]; if (!g){ g = G[key] = {key: key, a: 0, rooms: [], recs: []}; order.push(key); } g.a += a; if (room && g.rooms.indexOf(room) < 0) g.rooms.push(room); if (rec != null) g.recs.push(rec); };
    var nm = function(x, y){ try { var q = roomAt(x, y); return q ? roomLbl(q) : ""; } catch(e){ return ""; } };
    (S.tatami || []).forEach(function(r, i){
      if (!r) return;
      var key = r.za ? (r.det && r.det.m === "oki" ? "flOki" : "flAge") : r.fk ? fk961(r.fk) : "tatami:" + (r.st || "new");
      add(key, area138(r), nm((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2), i);
    });
    var def = fk961(S.flType);
    if (S.mode === "zo"){ add(def, restArea183(), "", null); }
    else {
      try { roomStats(+S.ch || 2400).forEach(function(m){
        if (m.f === "none") return;
        var a = Math.max(0, m.area - (m.tat || 0) - (m.zcut || 0)), key = fk961(m.ft || S.flType);
        if (m.rr && window.RR959){ var P = RR959.plan(m.rr, m.area); if (!P.finNew) return; key = P.finKind === "tatami" ? "tatami:new" : fk961(m.ft || RR959.ftFor(P, "")); }
        add(key, a, roomLbl(m.r), null);
      }); } catch(e){}
    }
    return order.map(function(k){ return G[k]; });
  }
  function tkOf961(g){
    var id = null;
    g.recs.forEach(function(i){ var r = S.tatami[i]; if (!id && r && r.tk388) id = r.tk388; });
    if (!id && S.tk959 && S.tk959[g.key]) id = S.tk959[g.key];
    if (!id && g.key === "flComp" && S.tk388) id = S.tk388;
    return id && typeof tkEntry388 === "function" ? tkEntry388(id) : null;
  }
  function pick961(g){
    if (!window.FL888 || !FL888.pickFk) return;
    FL888.pickFk(g.key, function(d, spec){
      try { pushUndo(); } catch(e){}
      var tk = spec && spec.tk || null;
      g.recs.forEach(function(i){ var r = S.tatami[i]; if (!r) return; if (tk) r.tk388 = tk; else delete r.tk388; if (spec && spec.pat) r.pat888 = spec.pat; });
      S.tk959 = S.tk959 || {}; if (tk) S.tk959[g.key] = tk; else delete S.tk959[g.key];
      if (g.key === "flComp"){ if (tk) S.tk388 = tk; else delete S.tk388; }
      save(); try { drawPlan(); } catch(e){} try { drawEst(); } catch(e){} try { drawSpec(); } catch(e){}
      var e = tk && typeof tkEntry388 === "function" ? tkEntry388(tk) : null;
      try { toast(e ? FKN961[g.key] + "を「" + e.maker + " " + e.name + "」にしました" : FKN961[g.key] + "は標準の値段で計算します"); } catch(x){}
    });
  }
  function tatSize961(){
    var T = [["kyo", "京間", "955×1910"], ["chukyo", "中京間（標準）", "910×1820"], ["edo", "江戸間", "880×1760"], ["danchi", "団地間", "850×1700"]], cur = S.tatami958 || "chukyo";
    $("mbox").innerHTML = "<h3>畳の大きさ</h3><p class='hint' style='margin-top:0'>帖の数え方と、畳の枚数に使います</p>" + T.map(function(t){ return "<button type='button' class='btn sub' data-ts961='" + t[0] + "' style='width:100%;min-height:48px;margin-top:6px;text-align:left;padding:0 14px;font-size:15px;" + (cur === t[0] ? "background:#1f2937;color:#fff" : "") + "'>" + t[1] + "<small style='font-weight:600;margin-left:8px;opacity:.8'>" + t[2] + "</small></button>"; }).join("") + "<div class='row' style='margin-top:10px'><button type='button' class='btn pri' id='ts961ok'>閉じる</button></div>";
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-ts961]").forEach(function(b){ b.onclick = function(){ var v = b.dataset.ts961; if (v === "chukyo") delete S.tatami958; else S.tatami958 = v; save(); try { drawPlan(); } catch(e){} try { drawEst(); } catch(e){} try { drawSpec(); } catch(e){} tatSize961(); }; });
    $("ts961ok").onclick = function(){ $("modal").hidden = true; };
  }
  function specList138(){
    var box = $("specFl138"); if (!box) return;
    if (!document.getElementById("fl961css")){ var st = document.createElement("style"); st.id = "fl961css";
      st.textContent = ".fl961row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef1f5}.fl961row:first-child{border-top:0}.fl961sw{width:42px;height:42px;border-radius:9px;flex:0 0 auto;border:1px solid rgba(0,0,0,.08)}.fl961t{flex:1;min-width:0;line-height:1.45}.fl961t b{font-size:15px;display:block}.fl961t small{display:block;font-size:12px;color:#4b5563}.fl961t small.p{color:#2563b0;font-weight:700}.fl961row .btn{flex:0 0 auto;min-height:42px;padding:0 12px;font-size:13.5px;white-space:nowrap}.fl961note{font-size:12.5px;color:#2563b0;background:#f1f5ff;border-radius:10px;padding:8px 10px;margin-top:8px;font-weight:700}.fl961h{font-size:15px;font-weight:800;margin:16px 0 2px}.fl961sub{font-size:12px;color:#6b7280;margin:0 0 6px}.fl961chips{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fl961chips button{min-height:44px;font-size:13.5px;padding:0 2px}.fl961chips button[aria-pressed=true]{background:#1f2937!important;color:#fff!important;border-color:#1f2937!important}.pro961{display:none}.pro840 .pro961,.exp961 .pro961{display:block}";
      document.head.appendChild(st); }
    var G = groups961(), rows = "";
    G.forEach(function(g, gi){
      var tat = /^tatami/.test(g.key), base = tat ? "tatami" : g.key, st = tat ? g.key.split(":")[1] : "";
      var name = tat ? "畳" + (st === "omote" ? "（表替え）" : st === "keep" ? "（今のまま）" : "") : (FKN961[g.key] || g.key);
      var amt = tat ? fmt(Math.round(jo958(g.a) * 10) / 10, 1) + "帖" : fmt(g.a, 1) + "㎡";
      var rm = g.rooms.filter(Boolean), where = rm.length ? rm.slice(0, 3).join("・") + (rm.length > 3 ? " ほか" + (rm.length - 3) + "部屋" : "") : "部屋を決めていない所";
      var tk = CATFK961[g.key] ? tkOf961(g) : null, sw = tk && tk.hex ? tk.hex : (SW961[base] || "#ddd");
      var info, btn = "";
      if (tat){ var ts = tatSize958(); info = "<small>大きさ：" + ts[0] + "（" + ts[1] + "×" + ts[2] + "）</small>"; btn = "<button type='button' class='btn' data-ts961='1'>大きさ</button>"; }
      else if (CATFK961[g.key]){ info = "<small class='p'>商品：" + (tk ? esc(tk.maker + " " + tk.name) : "まだ（標準の値段で計算）") + "</small>"; btn = "<button type='button' class='btn' data-pk961='" + gi + "'>" + (tk ? "変える" : "商品を選ぶ") + "</button>"; }
      else info = "<small>図面の［床］ボタンで変えられます</small>";
      rows += "<div class='fl961row'><span class='fl961sw' style='background:" + sw + "'></span><div class='fl961t'><b>" + name + "　" + amt + "</b><small>" + esc(where) + "</small>" + info + "</div>" + btn + "</div>";
    });
    if (!rows) rows = "<p class='hint' style='margin:4px 0'>まだ床がありません。図面で部屋を描くと、ここに出ます。</p>";
    var cur = fk961(S.flType), CH = [["flComp", "フローリング"], ["flCF", "クッションフロア"], ["floorFin", "フロアタイル"]];
    if (!CH.some(function(c){ return c[0] === cur; })) CH.push([cur, FKN961[cur] || cur]);
    box.innerHTML = "<div>" + rows + "</div><div class='fl961note'>どの部屋に何を張るかは、図面で部屋を押して決めます</div>"
      + "<div class='fl961h'>部屋を決めていない所の床</div><p class='fl961sub'>部屋ごとに決めていない所は、これで計算します</p>"
      + "<div class='fl961chips'>" + CH.map(function(c){ return "<button type='button' class='btn sub' data-ft961='" + c[0] + "' aria-pressed='" + (cur === c[0]) + "'>" + c[1] + "</button>"; }).join("") + "</div>";
    try { box.classList.toggle("exp961", localStorage.getItem("exp259") === "1"); } catch(e){}
    box.querySelectorAll("[data-pk961]").forEach(function(b){ b.onclick = function(){ pick961(G[+b.dataset.pk961]); }; });
    box.querySelectorAll("[data-ts961]").forEach(function(b){ b.onclick = function(){ tatSize961(); }; });
    box.querySelectorAll("[data-ft961]").forEach(function(b){ b.onclick = function(){ S.flType = b.dataset.ft961; save(); try { drawEst(); } catch(e){} try { drawPlan(); } catch(e){} try { drawSpec(); } catch(e){} }; });
  }
  /* 旧 drawSpec ラッパー（別名 _ds138・後段で specList138）は段階1で blk02 の統合 drawSpec へ畳み込み済み
     （後段として取り込み）。specList138 はこの IIFE の局所関数のため、統合側が HB 経由で呼べる様に登録だけ
     残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__specList138 = specList138;
/* ---------- 決め直しシート（det／za を持つレコード用） ---------- */
  function detSheet138(i){
    var r = (S.tatami || [])[i]; if (!r) return;
    /* CAD-1124：部屋ぜんぶに置いた置き床は、L字の部屋だと四角いくつかの記録に分かれている。1切れだけ変わらないよう、まとめて決め直す画面へ */
    try { var g1124 = window.OK1124 && r.za ? OK1124.zaGroups(S.tatami || []).get(r) : null; if (g1124 && g1124.g.recs.length > 1){ grpSheet183(g1124.g.recs.map(function(q){ return S.tatami.indexOf(q); }).filter(function(n){ return n >= 0; })); return; } } catch(e){}
    var kind = r.za ? "za" : (r.fk || "tatami");
    var d = r.det;
    var qs = qs138(kind, d);
    var h = "<h3>" + recTitle138(r) + "　" + fmt(area138(r), 1) + "㎡</h3>"
      + "<p class='hint' style='margin-top:0'>" + fmt(r.x1 - r.x0) + "×" + fmt(r.y1 - r.y0) + "　内容を決め直せます（見積に反映します）</p>";
    qs.forEach(function(q, qi){
      if (q.btn){ h += "<p class='hint' style='margin:10px 0 4px'>" + q.t + "</p><button type='button' class='btn sub' data-sq='" + qi + "' data-sv='0' style='width:100%;min-height:46px;text-align:left;padding:4px 12px;line-height:1.3'>" + q.btn + "　▸</button>"; return; }   /* CAD-1124 */
      h += "<p class='hint' style='margin:10px 0 4px'>" + q.t + "</p><div class='seg' style='flex-wrap:wrap'>"
        + q.o.map(function(op, oi){ return "<button type='button' data-sq='" + qi + "' data-sv='" + oi + "' aria-pressed='" + (String(d[q.k]) === String(op[0])) + "'" + (q.wide ? " style='flex:1 1 30%'" : "") + ">" + op[1] + "</button>"; }).join("")
        + (q.num ? "<button type='button' data-snum='" + qi + "'>数値で入力</button>" : "") + "</div>";
    });
    if (kind === "tatami"){   // CAD-191: 畳の状態（新調／表替え／既存）も、この決め直しシートで変えられるようにする
      h += "<p class='hint' style='margin:10px 0 4px'>状態</p><div class='seg' style='flex-wrap:wrap'>"
        + [["new", "新調"], ["omote", "表替え"], ["keep", "既存"]].map(function(x){ return "<button type='button' data-sst191='" + x[0] + "' aria-pressed='" + ((r.st || "new") === x[0]) + "'>" + x[1] + "</button>"; }).join("") + "</div>";
      /* CAD-1114（翔伍 12/14「隣の部屋と床がちがっても畳寄せ４方回す場合もある」）：壁の無い所（となりが違う床・同じ高さ）の縁。標準は畳寄せ */
      h += "<p class='hint' style='margin:10px 0 4px'>壁の無い所（となりが違う床）の縁</p><div class='seg' style='flex-wrap:wrap'>"
        + [["", "畳寄せ"], ["kam", "畳框"]].map(function(x){ return "<button type='button' data-sed1114='" + x[0] + "' aria-pressed='" + ((r.ed1114 || "") === x[0]) + "'>" + x[1] + "</button>"; }).join("") + "</div>";
      /* CAD-1117（翔伍 12/15「畳寄せの上に巾木回すかもえらべるように。綾羅木は回さない」）：標準は回さない */
      h += "<p class='hint' style='margin:10px 0 4px'>畳寄せの上の巾木</p><div class='seg' style='flex-wrap:wrap'>"
        + [["", "回さない"], ["1", "回す"]].map(function(x){ return "<button type='button' data-shb1116='" + x[0] + "' aria-pressed='" + (String(r.hb1116 || "") === x[0]) + "'>" + x[1] + "</button>"; }).join("") + "</div>";
    }
    h += "<div class='row'><button class='btn sub' id='dsDel' type='button' style='color:var(--ng)'>この床を消す</button><button class='btn pri' id='dsOk' type='button'>OK</button></div>";
    $("mbox").innerHTML = h;
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-sq]").forEach(function(b){
      b.onclick = function(){
        var q = qs138(kind, r.det)[+b.dataset.sq]; if (!q) return;
        var v = q.o[+b.dataset.sv][0];
        if (q.k === "okp" && window.OK1124){   /* CAD-1124：置き床の組み方。「細かく決める」は1枚の画面で決めて戻る */
          if (v === "c"){ $("modal").hidden = true; OK1124.zaOpen(r.det, {title: recTitle138(r), area: area138(r), w: r.x1 - r.x0, hh: r.y1 - r.y0}, function(){ syncZaRecord138(r); save(); drawPlan(); }, pushUndo); var tm1124 = setInterval(function(){ if (!document.getElementById("ok1124s")){ clearInterval(tm1124); detSheet138(i); } }, 150); return; }
          pushUndo(); OK1124.zaSet(r.det, v); syncZaRecord138(r); save(); drawPlan(); detSheet138(i); return;
        }
        pushUndo();
        if (q.k === "m"){
          var keepU = r.det.under;
          r.det = stdZa138(v); r.det.under = keepU;
          r.fk = armFk138("za", r.det);
          r.st = "fl:" + r.fk;
        } else r.det[q.k] = v;
        if (q.k === "fin" && window.OK1124 && OK1124.zaOn(r.det)) OK1124.zaFix(r.det);   /* CAD-1124：上の仕上げの厚みで、入る高さが変わる */
        syncZaRecord138(r);
        save(); drawPlan(); detSheet138(i);
      };
    });
    $("mbox").querySelectorAll("[data-sst191]").forEach(function(b){   // CAD-191: 状態の書き換え（見積は tatamiRows が r.st を読んで連動）
      b.onclick = function(){ pushUndo(); r.st = b.dataset.sst191; save(); drawPlan(); detSheet138(i); };
    });
    $("mbox").querySelectorAll("[data-shb1116]").forEach(function(b){   // CAD-1116：畳寄せの上の巾木（見積の巾木と立体の巾木が読む）
      b.onclick = function(){ pushUndo(); if (b.dataset.shb1116) r.hb1116 = 1; else delete r.hb1116; save(); drawPlan(); detSheet138(i); };
    });
    $("mbox").querySelectorAll("[data-sed1114]").forEach(function(b){   // CAD-1114：壁の無い所の縁（見積の畳寄せ・畳框と立体が読む）
      b.onclick = function(){ pushUndo(); if (b.dataset.sed1114) r.ed1114 = b.dataset.sed1114; else delete r.ed1114; save(); drawPlan(); detSheet138(i); };
    });
    $("mbox").querySelectorAll("[data-snum]").forEach(function(b){
      b.onclick = function(){
        openPad({title: "高さ（mm）", value: String(r.det.h || ""), done: function(v){
          var n = parseFloat(v);
          if (n > 0){ pushUndo(); r.det.h = Math.round(n); syncZaRecord138(r); save(); drawPlan(); detSheet138(i); }
        }});
      };
    });
    $("dsOk").onclick = function(){ $("modal").hidden = true; };
    $("dsDel").onclick = function(){ pushUndo(); S.tatami.splice(i, 1); save(); $("modal").hidden = true; drawPlan(); };
  }
  /* 旧 tatSheet ラッパー（別名 _ts138・za／det 持ちなら detSheet138 へ分岐）は段階1で blk02 の統合 tatSheet へ
     畳み込み済み（分岐として取り込み。判定は元の条件式のまま）。実体 detSheet138 はこの IIFE の局所関数のため、
     統合側が HB 経由で呼べる様に登録だけ残す（当たれば true、外れれば false。registry の94種には含めない
     HB 内部専用の口）。 */
  HB.__tatSheetBranch66 = function(i){
    var r = (S.tatami || [])[i];
    if (r && (r.za || r.det)){ detSheet138(i); return true; }
    return false;
  };

  /* 画面を移動したらバーは閉じる：旧 go ラッパー（別名 _go138）は段階1で blk02 の統合 go へ畳み込み済み（前段として取り込み）。
     closeBar138 はこの IIFE の局所関数のため、統合 go から呼べるよう HB へ出す（次の1行。window ミラーの94種には含めない HB 内部専用の口）。 */
  HB.__closeBar138 = closeBar138;
})();
