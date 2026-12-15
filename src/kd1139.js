// @block kd1139
/* ===== CAD-1139（翔伍 12/15「在庫もってるからそれを使うとかよくある。見積もりはそれでよくても、工事台帳の金額もかわる」）=====
   見積の原価を、書類アプリ（見積帳）の工事台帳の「予算」に渡す口（window.__goseiCost）。
   ・見積（お客さんの値段）は何も変えない。calc() を数えるだけ。在庫かどうかは見積では聞かない（台帳の側で印を付ける）。
   ・行の鍵は見積の画面と同じ（場所|品名。EST721 の rowsOf）。台帳はこの鍵で「在庫」の印を覚える。
   ・費目（材料費／労務費／外注費／経費）の決め方。職種は［職人さんに送る］（TR1037.tradeOf）と同じ分け方：
       諸経費・申請・処分・仮設トイレ・交通費 ＝ 経費
       業者さんの金額（この現場だけ・gyo1000）＝ 外注費
       大工手間・人工の単価・「大工」の行（応援は外注）＝ 労務費
       木材・合板・ボード・サッシ・定価から選んだ物・金物代（単価表の行ではない物）＝ 材料費
       単価表の行：大工の工事（大工・解体・建具）は 手間・解体＝労務費／そのほか（断熱材・金物）＝材料費
                   ほかの職種は 物の数え方（本・枚・個・台…）で人の仕事の言葉が無い＝材料費／そのほか＝外注費（業者さんの材工）
   ・別途・外した行・0円の行は渡さない（見積の合計に入っていない物は予算にも入れない）。 */
(function(){
"use strict";
if (window.KD1139) return;
var UNIT = null;
function unitOf(key){
  if (!UNIT){ UNIT = {}; try { WORK.forEach(function(w){ UNIT[w[0]] = String(w[2] || "").replace(/^円\//, ""); }); } catch(e){} }
  return UNIT[key] || "";
}
var KEIHI = /処分|産廃|仮設トイレ|交通費|移動の手間|駐車|申請|近隣|保険|地鎮祭|道路使用/;
var HITO = /手間|取付|取り付け|工事|加工|運搬|設置|施工|張り|貼り|塗り|交換|清掃/;   /* 人の仕事の言葉 */
var MONO = /^(本|個|枚|梱|巻|袋|台|セット|缶|箱|丁|組)$/;                              /* 物の数え方 */
function himoku(x){
  var n = String(x.name || ""), c = x.cat, k = x.kind, u = k === "work" ? unitOf(x.key) : "";
  if (c === "諸経費・申請" || k === "shokei" || k === "shobun" || KEIHI.test(n)) return "経費";
  if (x.gy) return "外注費";
  if (k === "daikuBase391" || /人工/.test(u) || (/大工/.test(n) && !/応援/.test(n))) return "労務費";
  if (/プレカット/.test(n) || k !== "work") return "材料費";
  var t = ""; try { t = window.TR1037 && TR1037.tradeOf ? TR1037.tradeOf({cat: c, name: n}) : ""; } catch(e){}
  if (t === "daiku" || t === "kaitai" || t === "tategu") return /手間|人工|刻み|解体|撤去|はつり/.test(n) ? "労務費" : "材料費";
  if (MONO.test(u) && !HITO.test(n)) return "材料費";
  return "外注費";
}
function rows(){
  if (!window.EST721 || !EST721._rowsCost) return null;
  var R = EST721._rowsCost(); if (!Array.isArray(R)) return null;
  var out = [];
  R.forEach(function(x){
    var b = Math.round(+x.cost || 0); if (!(b > 0)) return;
    var q = String(x.qty || "").replace(/\s+/g, " ").trim(); if (q.length > 24) q = q.slice(0, 24) + "…";
    out.push({ k: x.k, cat: himoku(x), name: x.name, sub: [x.place, q].filter(Boolean).join("・"), bud: b });
  });
  return out;
}
window.KD1139 = { rows: rows, himoku: himoku };
/* 書類アプリ（見積帳）が台帳を開いた時に呼ぶ。今開いている現場の分だけ返す（cadId で台帳と突き合わせる） */
window.__goseiCost = function(){
  try { var R = rows(); if (!R) return null; return { cadId: String(PJ.cur || ""), rows: R, sum: R.reduce(function(a, r){ return a + r.bud; }, 0) }; } catch(e){ return null; }
};
})();
