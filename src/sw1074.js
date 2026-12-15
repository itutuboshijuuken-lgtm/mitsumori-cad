// @block sw1074
/* ===== CAD-1074（翔伍 12/07「スイッチ・クロスの色…は当たり前にカタログの実際の商品から選ぶ」・12/09 じゅうちゃんのスイッチのカタログ）=====
   図面・立体で選んだスイッチ・コンセント（S.fx の switch・outlet）に［商品・色］。
   じゅうちゃんのカタログ（group「スイッチ・コンセント」：パナソニック コスモシリーズワイド21・アドバンス、神保 NK・J-WIDE、東芝 WIDE i）から選ぶ。
   選んだ物は fx.cat705（定価・色の名前・colorHex）。見積は「商品（定価×掛率）」＋「配線・取付の手間」の2行に分かれる（17_壁の面 の fxRows。材工の行には入れない＝二重に数えない）。
   立体のプレートの色（colorHex）は立体の持ち場（Fable）に頼む */
(function(){
  if (window.SW1074) return;
  /* 12/11 時点のカタログは部品ごとの値段・色見本の色なしで「1か所の一式」を選べないので、ボタンは隠しておく。
     じゅうちゃんの直し（jyuu/指示/1211-スイッチのカタログを1か所の一式に.md）が入ったら READY を true にする */
  var READY = true;   /* CAD-1138（翔伍 12/15「はい」）：直った3件（コスモワイド21・J・WIDE・WIDE i）が届いたので出す。直っていないアドバンス・NK は 457 の openEq で出さない */
  function ok(o){ return !!(READY && o && (o.k === "switch" || o.k === "outlet") && window.CAT705 && typeof CAT705.openEq === "function"); }
  function pick(o, cb){
    if (!ok(o)) return;
    CAT705.openEq(o, "sw", function(sa){
      try { if (typeof toast === "function") toast((o.k === "outlet" ? "コンセント" : "スイッチ") + "を「" + ((sa && sa.cat705 && sa.cat705.label) || "") + "」にしました（見積は定価×掛率＋配線・取付）"); } catch(e){}
      try { if (cb) cb(sa); } catch(e){}
      try { if (window.RITTAI && RITTAI.sync) RITTAI.sync(); } catch(e){}
    });
  }
  window.SW1074 = { ok: ok, pick: pick, ready: function(v){ if (arguments.length) READY = !!v; return READY; } };
})();
