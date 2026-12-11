
/* ---------- 寸法パッド：光った数字を1つずつ押して入れる（本番の案内） ---------- */
(function(){
  if (typeof editEdge !== "function") return;
  const STD = [3640, 2730, 1820, 910, 455, 227.5];
  const HINT_DEF = "👆 上の数字は、<b>押すたびに足されます</b>（例：1,820を2回 → 3,640）。まちがえたら ⌫ で消す。<b>＋ −</b> で計算もできます";
  let G = null;
  const padEl = document.getElementById("pad");
  if (!document.getElementById("padGlowSty")){
    const st = document.createElement("style"); st.id = "padGlowSty";
    st.textContent = "#padStd button.padGlowBtn{animation:padGlowAnim .8s ease-in-out infinite;font-weight:800;color:#111}#padStd button.padGlowBtn{border-color:#FF6A00}@keyframes padGlowAnim{0%,100%{background-color:#FFB300;box-shadow:0 0 0 3px #FF6A00,0 0 16px 5px rgba(255,140,0,.55)}50%{background-color:#FFE082;box-shadow:0 0 0 3px #FF6A00,0 0 4px 1px rgba(255,140,0,.25)}}";
    document.head.appendChild(st);
  }
  function decompose(v){
    let rem = v; const seq = [];
    for (const s of STD){ while (rem >= s - 0.01 && seq.length < 5){ seq.push(s); rem -= s; } }
    return (Math.abs(rem) < 0.6 && seq.length >= 1 && seq.length <= 4) ? seq : null;
  }
  function btns(){ return [...document.querySelectorAll("#padStd button")]; }
  function paint(){
    if (!G) return;
    const target = G.seq[G.idx];
    btns().forEach(b => {
      const val = parseFloat(b.textContent.replace(/,/g, ""));
      if (val === target){ b.classList.add("padGlowBtn"); b.style.animation = ""; b.style.opacity = ""; }
      else { b.classList.remove("padGlowBtn"); b.style.animation = ""; b.style.opacity = ".45"; }
    });
    const h = document.getElementById("padStdHint");
    if (h) h.innerHTML = "👆 <b>光っている数字</b>を押してください。押すたびに、足されていきます";
  }
  function clear(){
    if (!G) return; G = null;
    btns().forEach(b => { b.classList.remove("padGlowBtn"); b.style.animation = ""; b.style.opacity = ""; });
    const h = document.getElementById("padStdHint");
    if (h) h.innerHTML = HINT_DEF;
  }
  if (padEl){
    new MutationObserver(() => { if (padEl.hidden) clear(); }).observe(padEl, { attributes: true, attributeFilter: ["hidden"] });
    padEl.addEventListener("click", ev2 => {
      if (!G) return;
      const stdBtn = ev2.target.closest ? ev2.target.closest("#padStd button") : null;
      setTimeout(() => {
        if (!G) return;
        if (!stdBtn){ clear(); return; }
        const val = parseFloat(stdBtn.textContent.replace(/,/g, ""));
        if (val !== G.seq[G.idx]){ clear(); return; }
        G.idx++;
        if (G.idx >= G.seq.length){ clear(); return; }
        paint();
      }, 0);
    }, true);
  }
  /* 旧 editEdge ラッパー（後段のみ）は段階2で blk02 の統合 editEdge へ畳み込み済み。
     実体は IIFE 局所（clear）を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の95種には含めない HB 内部専用の口）。 */
  HB.__eePost40 = function(){ clear(); if (HB.__nbtut) return; };
  /* CAD-82: 本番では「光っている数字」の案内を出さない。数字ボタンは全部同じ見た目にし、説明文は通常の文のままにする */
})();
