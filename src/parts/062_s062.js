
/* ---------- CAD-21：チュートリアル1手目で、なぞる図面を必ず見せる ---------- */
(function(){
  let lastStep = -1;
  setInterval(() => {
    try {
      if (HB.__nbtut !== 1){ lastStep = -1; return; }
      const b = document.getElementById("nbBub");
      const t = b ? b.textContent.replace(/\s+/g, " ").trim() : "";
      const m = t.match(/^(\d+) \//);
      const n = m ? +m[1] : 0;
      if (n === 1){
        const ink = document.getElementById("inkG");
        const blank = typeof S !== "undefined" && !S.edges && ink && ink.childNodes.length === 0;
        const g = document.getElementById("drawGhost");
        if (g && blank && g.style.display === "none") g.style.display = "";
        if (lastStep !== 1){
          const d = document.getElementById("draw");
          if (d && d.scrollIntoView) d.scrollIntoView({ block: "center" });
        }
      }
      lastStep = n;
    } catch(e){}
  }, 500);
})();
