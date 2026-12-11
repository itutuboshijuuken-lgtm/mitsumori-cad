
/* CAD-491：別棟（エキスパンション）でつなぐ時は、つなぐ辺にも壁・柱・外壁・断熱を拾う（見積の時だけ S.noWall を外す。図面は今のまま） */
(function(){
  if (typeof calc !== "function" || calc.__j491) return;
  var c0 = calc;
  window.calc = function(){
    if (S.mode === "zo" && S.join490 === "betsu" && typeof S.noWall === "number" && S.noWall >= 0){ var nw = S.noWall; S.noWall = -1; S.__nw490 = nw; try { return c0.apply(this, arguments); } finally { S.noWall = nw; delete S.__nw490; } }
    return c0.apply(this, arguments);
  };
  window.calc.__j491 = true;
})();
