
/* ================= CAD-222：くりぬき（壁を貫通させる物） =================
   本人の確認（2026-11-12）：ニッチはその面だけ、くりぬきは壁をくり抜いて貫通し、両面に出る。
   ・fx の記録に sd（面）を持たせない形にする。描画（fxSvg／fxSvgFace189）と当たり判定
     （fxHitItem／faceHitItem）は、sd がある時だけ片面に絞る作りなので、sd が無ければ
     両面に出て、両面から選べる。記録は1つなので、片側から消せば両方消える。
   ・置く操作（fxPlace／fxPlaceArea）は間仕切りで sd を付けるので、置いた直後に
     くりぬきだけ sd を外すよう包む（CAD-220 と同じ後段方式）。
   ・見積はニッチと同じ「か所」で拾う。仮単価 fxKuri＝18,000円/か所（材工）。 */
(function(){
  "use strict";
  try {
    FK.kuri = ["くりぬき", "area"];
    FKDEF.kuri = {len: 600, z: 1200, hgt: 400};
    FKPRE.kuri = {w: [300, 450, 600], h: [300, 400, 600]};
    if (!AREA.includes("kuri")) AREA.push("kuri");
    FKCOL.kuri = "#3A332A";
    WORK.push(["fxKuri", "くりぬき（貫通・材工）", "円/か所", 0, 18000]);
    var fxRows222base = fxRows;
    fxRows = function(work, sheet){
      fxRows222base(work, sheet);
      var n = (S.fx || []).filter(function(f){ return f.k === "kuri"; }).length;
      if (n) work("fxKuri", "くりぬき（貫通）", n, "か所");
    };
    var stripSd222 = function(n0){
      try {
        if ((S.fx || []).length > n0){
          var f = S.fx[S.fx.length - 1];
          if (f && f.k === "kuri" && f.sd){ delete f.sd; save(); }
        }
      } catch(e){}
    };
    var fxPlace222base = fxPlace;
    fxPlace = function(hit){ var n0 = (S.fx || []).length; var r = fxPlace222base(hit); stripSd222(n0); return r; };
    var fxPlaceArea222base = fxPlaceArea;
    fxPlaceArea = function(a, b){ var n0 = (S.fx || []).length; var r = fxPlaceArea222base(a, b); stripSd222(n0); return r; };
    HB.__cad222 = {kuri: true, fxKuriPrice: 18000};
  } catch(e){}
})();
