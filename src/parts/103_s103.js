
/* ---------- CAD-179：室内図の「立体で見る」で回しても、部屋の中の立体のまま ---------- */
(function(){
  "use strict";
  /* 文脈フラグ: 「いま #iso に出ているのが、選んだ部屋の中の立体（drawRoom）か」。
     立て・落としは描画ラッパーだけが行い、回転ボタンの捕捉側は読むだけ。 */
  HB.__isoRoom179 = false;
  /* 旧 drawRoom ラッパー（別名 oRoom179・後段で文脈フラグ HB.__isoRoom179 を立て直す）は段階1で
     blk02 の統合 drawRoom へ畳み込み済み（後段として取り込み。文面は統合側に verbatim で移設）。
     このブロックの段が載った印は次の1行（registry の94種には含めない HB 内部専用の印）。 */
  HB.__seg179 = true;
  /* 旧 drawIso ラッパー（別名 oIso179・前段で文脈フラグ HB.__isoRoom179 を落とす）は段階1で blk02 の
     統合 drawIso へ畳み込み済み（前段として取り込み。drawRoom 側の後段と対になる点は従来通り）。
     印は上の HB.__seg179 を共用する。 */
  /* 回転ボタン（#rotL/#rotR の行）に捕捉リスナー。本文のハンドラは
     ボタン自身に付いているので、親の行で捕捉すれば先に止められる。
     文脈ONの時だけ止めて、回転量（rotL=+3／rotR=+1）と保存は従来と
     全く同じにし、描き直し先を drawRoom（部屋の中の立体）にする。
     文脈OFFでは何もしない。行は左右ボタン共通なのでリスナーは1つ。 */
  var row179 = null;
  ["rotL", "rotR"].forEach(function(id){ var b = document.getElementById(id); if (!row179 && b && b.parentNode) row179 = b.parentNode; });
  if (row179 && !row179.__v179){
    row179.__v179 = true;
    row179.addEventListener("click", function(e){
      if (!HB.__isoRoom179) return;
      var t = e.target, bL = document.getElementById("rotL"), bR = document.getElementById("rotR"), d = 0;
      if (bL && (t === bL || (t && bL.contains && bL.contains(t)))) d = 3;
      else if (bR && (t === bR || (t && bR.contains && bR.contains(t)))) d = 1;
      else return;
      e.stopPropagation(); e.preventDefault();
      try { S.rot = (S.rot || 0) + d; save(); drawRoom(); } catch(err){}
    }, true);
  }
})();
