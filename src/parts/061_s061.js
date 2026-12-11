
/* ---------- CAD-20：押してほしい場面では「決定」も光らせる ---------- */
(function(){
  if (!document.getElementById("padOkSty")){
    const st = document.createElement("style"); st.id = "padOkSty";
    st.textContent = "#pad [data-k='ok'].padGlowBtn,#enclBar #ecOkN.padGlowBtn,#enclBar #ecOk.padGlowBtn{animation:padGlowAnim .8s ease-in-out infinite;font-weight:900;color:#111;border-color:#FF6A00}@keyframes padGlowAnim{0%,100%{background-color:#FFB300;box-shadow:0 0 0 3px #FF6A00,0 0 16px 5px rgba(255,140,0,.55)}50%{background-color:#FFE082;box-shadow:0 0 0 3px #FF6A00,0 0 4px 1px rgba(255,140,0,.25)}}";
    document.head.appendChild(st);
  }
  const padEl = document.getElementById("pad");
  function tick(){
    try {
      if (padEl){
        const ok = padEl.querySelector("[data-k='ok']");
        if (ok){
          let on = false;
          if (!padEl.hidden){
            const res = document.getElementById("padRes");
            const t = res ? res.textContent.replace(/,/g, "").trim() : "";
            on = t !== "" && t !== "—" && isFinite(parseFloat(t));
          }
          ok.classList.toggle("padGlowBtn", on && document.body.classList.contains("nbtutRun"));
        }
      }
      const hasDraft = typeof encl !== "undefined" && !!(encl && encl.r);
      ["ecOkN", "ecOk"].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.classList.toggle("padGlowBtn", hasDraft && document.body.classList.contains("nbtutRun"));
      });
    } catch(e){}
  }
  setInterval(tick, 250);
})();
