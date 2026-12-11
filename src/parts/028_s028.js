
/* ---------- ①描く：何も描いていない時の案内（指の動き） ---------- */
(function(){
  const svg = document.getElementById("draw"); if (!svg) return;
  const NS = "http://www.w3.org/2000/svg", g = document.createElementNS(NS, "g"); g.id = "drawGhost"; g.setAttribute("pointer-events", "none");
  const P = "M80 110 C140 100 220 112 282 104 C290 160 280 210 288 258 C220 266 140 256 82 262 C76 210 86 160 80 110 Z";
  g.innerHTML = `<path d="${P}" fill="none" stroke="#9DB7D8" stroke-width="4" stroke-dasharray="8 8" stroke-linecap="round"/>
    <g><text x="-6" y="10" style="font-size:30px">👆</text><animateMotion dur="3.6s" repeatCount="indefinite" path="${P}"/></g>
    <text x="180" y="174" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#2563B0">指で、ぐるっと一周なぞる</text>
    <text x="180" y="198" text-anchor="middle" style="font-size:12.5px;font-weight:700;fill:#5B6775">自動で、まっすぐにそろいます</text>
    <text x="180" y="222" text-anchor="middle" style="font-size:12px;fill:#5B6775">寸法は、あとで数字で直せます</text>`;
  svg.appendChild(g);
  function tick(){
    const ink = document.getElementById("inkG"), drawing = ink && ink.childNodes.length > 0;
    const demo = !!document.getElementById("demoInk") || !!document.getElementById("demoCap");
    const blank = typeof S !== "undefined" && !S.edges;
    const showG = !!HB.__nbtut && blank && !drawing && !demo;
    g.style.display = showG ? "" : "none";
    const h = document.getElementById("drawHint"); if (h && showG) h.style.display = "none";
  }
  svg.addEventListener("pointerdown", () => { g.style.display = "none"; }, true);
  setInterval(tick, 400); tick();
})();
