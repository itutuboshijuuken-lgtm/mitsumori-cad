
/* CAD-558（初めての人レビューの直しキュー2件目）：⑤完成図で、今の屋根の形の名前を立体の近くに文字で出す。
   形を変えたら表示も追随する。表示だけの追加で、屋根の計算・見積・保存には触らない。 */
(function(){
  function name558(){
    try {
      if (S.riku412 && S.roof === "kata") return "陸屋根";
      if (S.roof === "yose" && S.iri446) return "入母屋";
      return {kata: "片流れ", kiri: "切妻", yose: "寄棟", mune: "招き屋根"}[S.roof] || "";
    } catch(e){ return ""; }
  }
  function sync558(){
    try {
      var iso = document.getElementById("iso");
      if (!iso || !iso.parentNode) return;
      var el = document.getElementById("roofName558");
      if (!el){
        el = document.createElement("div");
        el.id = "roofName558";
        iso.parentNode.insertBefore(el, iso);
      }
      var st6 = document.getElementById("st6"), cnv = document.getElementById("h3d"), show = false;
      if (st6 && !st6.hidden && !document.body.classList.contains("nbtutRun")){
        var isoVis = iso.style.display !== "none" && !!iso.getClientRects().length;
        var cnvVis = cnv && cnv.style.display !== "none" && !!cnv.getClientRects().length;
        if (isoVis) show = true;
        else if (cnvVis){
          var ib = document.querySelector('[data-h3dv="in"]');
          show = !(ib && ib.getAttribute("aria-pressed") === "true");   /* 室内を見ている間は出さない */
        }
      }
      var nm = name558();
      if (!nm) show = false;
      el.style.display = show ? "" : "none";
      if (show){ var t = "屋根の形：" + nm; if (el.textContent !== t) el.textContent = t; }
    } catch(e){}
  }
  setInterval(sync558, 500);
  document.addEventListener("click", function(){ setTimeout(sync558, 60); }, true);
  sync558();
})();
