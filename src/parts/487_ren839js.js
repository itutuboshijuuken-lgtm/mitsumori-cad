
/* CAD-839：カタログから選んで一部分に貼った物は、見積を「定価×掛率＋張り手間」（wcCuts831→wcRows831）で出すので、今までの材工の行（エコカラット㎡・タイル・板張り・腰壁）から外す */
(function(){
  if (typeof fxRows !== "function" || fxRows.__c839) return;
  var f0 = fxRows;
  fxRows = function(){
    var sw = [];
    (S.fx || []).forEach(function(f){ if (f && f.k !== "accent" && f.cat && CATK839.has(f.k)){ f.__k839 = f.k; f.k = "cat839"; sw.push(f); } });
    try { return f0.apply(this, arguments); } finally { sw.forEach(function(f){ f.k = f.__k839; delete f.__k839; });
      try { var n841 = window.RITTAI && RITTAI.tsuke841 ? RITTAI.tsuke841() : 0; if (n841 > 0) arguments[0]("tsuke841", "付け柱（聚楽・珪藻土の壁）", n841, "本", n841 + "本（両端と" + (S.tsukeP841 === 1820 ? "1,820" : "910") + "ごと・窓とドアの所はなし） × " + fmt(workP("tsuke841").p) + "円"); } catch(e){} }   /* CAD-841 */
  };
  fxRows.__c839 = true;
})();
