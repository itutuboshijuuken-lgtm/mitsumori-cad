
/* ---------- CAD-19：チュートリアルの寸法と坪数の所に、目立つ見出し ---------- */
(function(){
  function mkBanner(){
    const d = document.createElement("div");
    d.style.cssText = "display:none;background:#FFC400;border:3px solid #FF6A00;border-radius:12px;padding:10px 12px;margin-bottom:10px;color:#111";
    d.innerHTML = "<div style=\"font-size:17px;font-weight:900;line-height:1.35\">🏠 はじめての練習：8坪の平屋を作ります</div><div style=\"font-size:13px;font-weight:700;margin-top:2px\">ここでは、この寸法の通りに作ってください</div>";
    return d;
  }
  const st2 = document.getElementById("st2");
  const st1 = document.getElementById("st1");
  if (!st2 || !st1) return;
  const b2 = mkBanner(); st2.parentNode.insertBefore(b2, st2);
  const b3 = mkBanner(); st1.parentNode.insertBefore(b3, st1);
  b2.id = "tutHead2"; b3.id = "tutHead3";
  setInterval(() => {
    let n = 0;
    try {
      if (HB.__nbtut === 1){
        const b = document.getElementById("nbBub");
        const t = b ? b.textContent.replace(/\s+/g, " ").trim() : "";
        const m = t.match(/^(\d+) \//);
        n = m ? +m[1] : 0;
      }
    } catch(e){}
    b2.style.display = n === 2 ? "" : "none";
    b3.style.display = n === 3 ? "" : "none";
  }, 300);
})();
