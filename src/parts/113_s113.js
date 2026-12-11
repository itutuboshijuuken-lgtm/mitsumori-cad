
/* ================= CAD-207：間取りの配置の吸着（スナップ） =================
   本人の決定（2026-11-13、理解確認「そう」済み）：
   間取りの中で物を置く時・間仕切りを描く時の位置を、次の優先順位で吸着させる。
   目的は、寸法表示に2、3mmのずれが出ない事と、連続配置の並びがそろう事。
     1. 並び（最優先）：前に置いた同じ種類の物の並び（横の列＝同じY、縦の列＝
        同じX）と誤差の範囲で近ければ、その並びにぴったり合わせる。直角方向の
        座標だけをそろえ、並び方向の位置は押した所のまま。
     2. 227.5ピッチ：モジュールのピッチ線に近ければ吸う（原点は家の外形の
        最小角＝gSnap と同じ約束。モジュール1000の物件ではピッチ500）。
     3. 5mm単位：どちらにも近くなければ5mm単位に丸める。
   しきい値：並び 120mm 以内／ピッチ 60mm 以内。どちらも「ほぼ同じ・ほぼ線上」
   の範囲だけで、勝手に遠くへは動かさない。
   効くのは「置く操作の計算点」だけ（照明・床置き・壁付けの壁沿い位置・
   サッシの壁沿い位置）。読み込んだデータの位置は動かさない。数字入力と
   コントローラーの移動は今のまま。家の輪郭をなぞる「描く」画面には効かせない。
   間仕切りの指描きは従来から gSnap（ピッチ）＋壁への接続で端が決まっており、
   この決定と一致しているため変更していない。 */
HB.__snap207 = (function(){
  "use strict";
  var ALIGN = 120, PTH = 60;
  function pitch(){ return (typeof S !== "undefined" && S.modul === "1000") ? 500 : 227.5; }
  function org(axis){ try { var b = bbox(); return axis === "x" ? b.x0 : b.y0; } catch(e){ return 0; } }
  function one(v, aligns, origin){
    var best = null, bd = ALIGN + 0.001;
    for (var i = 0; i < aligns.length; i++){ var d = Math.abs(aligns[i] - v); if (d < bd){ bd = d; best = aligns[i]; } }
    if (best != null) return best;
    var p = pitch(), pv = origin + Math.round((v - origin) / p) * p;
    if (Math.abs(pv - v) <= PTH) return pv;
    return Math.round(v / 5) * 5;
  }
  function pair(list, pt){
    return [ one(pt[0], list.map(function(o){ return o.x; }), org("x")),
             one(pt[1], list.map(function(o){ return o.y; }), org("y")) ];
  }
  return {
    /* 照明：同じ種類の照明同士で並びをそろえる */
    lt: function(kind, mm){ return pair((typeof S !== "undefined" && S.lights || []).filter(function(l){ return l.k === kind; }), mm); },
    /* 床置き：同じ種類の tenken 同士で並びをそろえる */
    tk: function(kind, c){ return pair((typeof S !== "undefined" && S.tenken || []).filter(function(o){ return o.k === kind; }), c); },
    /* 壁付け：壁に沿った位置（al）。並びは同じ種類で、同じ向きの壁に付いた物の沿い座標 */
    eq: function(kind, al, vert){
      var list = (typeof S !== "undefined" && S.tenken || []).filter(function(o){
        if (o.k !== kind) return false;
        return vert ? (o.dir === "w" || o.dir === "e") : (o.dir === "n" || o.dir === "s");
      });
      return one(al, list.map(function(o){ return vert ? o.y : o.x; }), org(vert ? "y" : "x"));
    },
    /* サッシ・建具：壁に沿った位置（pos）。並びは同じ cat の pos、ピッチの原点は壁の始点（0） */
    sash: function(cat, raw){
      var list = (typeof S !== "undefined" && S.sashes || []).filter(function(s){ return s.drawn && s.cat === cat; });
      return one(raw, list.map(function(s){ return s.pos; }), 0);
    }
  };
})();
