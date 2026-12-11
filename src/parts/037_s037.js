
/* ---------- 内装リフォームの仕様：床 → 床の仕上げ材 → 壁 → … → 断熱材 → 部屋ごと、の順にそろえる（新築・増築は元のまま） ---------- */
function rfSpecOrder(){
  try {
    const rf0 = document.querySelector("#st4 > .rf"), nopt = document.querySelector("#st4 > .nopt"); if (!rf0 || !nopt) return;
    if (document.getElementById("st4").classList.contains("v840") && document.querySelector("#st4 .danPart")) return;   /* CAD-840：新しい仕様の画面が並べるので、ここでは動かさない */
    const isRf = typeof RF === "function" && RF();
    let flH = document.getElementById("flHead");
    if (!flH){ const h = [...nopt.children].find(c => c.tagName === "H2" && /^床の仕上げ/.test(c.textContent.trim())); if (h){ h.id = "flHead"; flH = h; } }
    const flC = document.getElementById("flType");
    let dan = [...document.querySelectorAll("#st4 .danPart")];
    const det = document.querySelector("#st4 details.rfAdv");
    if (!dan.length && det){
      const kids = [...det.children], i0 = kids.findIndex(c => c.tagName === "H2" && /断熱材/.test(c.textContent)), i1 = kids.findIndex((c, j) => j > i0 && c.tagName === "H2");
      if (i0 >= 0){ dan = kids.slice(i0, i1 > 0 ? i1 : kids.length); dan.forEach(x => x.classList.add("danPart")); }
    }
    const sum = det && det.querySelector("summary");
    if (isRf){
      const fl = document.getElementById("rfFloor"), h2r = document.getElementById("rfRoomsHint") && document.getElementById("rfRoomsHint").previousElementSibling;
      if (flH && flC && fl && flC.parentNode !== rf0){ rf0.insertBefore(flC, fl.nextSibling); rf0.insertBefore(flH, flC); }
      if (flH) flH.textContent = "床の仕上げ材";
      if (dan.length && h2r && dan[0].parentNode !== rf0) dan.forEach(x => rf0.insertBefore(x, h2r));
      if (sum && sum.dataset.o !== "1"){ sum.dataset.o = "1"; sum.dataset.t = sum.textContent; sum.textContent = "内装のボード（こだわる人向け）"; }
    } else {
      if (flH && flC && flC.parentNode === rf0){ nopt.insertBefore(flC, nopt.firstChild); nopt.insertBefore(flH, flC); }
      if (flH) flH.textContent = "床の仕上げ";
      if (dan.length && det && dan[0].parentNode !== det){ const ref = sum ? sum.nextSibling : det.firstChild; dan.forEach(x => det.insertBefore(x, ref)); }
      if (sum && sum.dataset.o === "1"){ sum.dataset.o = ""; sum.textContent = sum.dataset.t || "断熱材・内装ボード（こだわる人向け）"; }
    }
  } catch(e){}
}
(function(){
  /* 旧 go ラッパー（別名 g）は段階1で blk02 の統合 go へ畳み込み済み（rfSpecOrder() は後段として取り込み）。 */
  /* 旧 modeUI ラッパー（別名 m・後段で rfSpecOrder）は段階1で blk02 の統合 modeUI へ畳み込み済み
     （後段として取り込み。rfSpecOrder はこのブロックの全局関数のため統合側から直接呼ぶ）。 */
  setInterval(rfSpecOrder, 600); rfSpecOrder();
})();
