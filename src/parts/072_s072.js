
/* ---------- CAD-96：選んだ物が透明パネルの裏に来る時、図面の位置だけずらして見える所に出す（大きさは変えない） ---------- */
(function(){
  function panSel96(){
    /* CAD-361：全画面で物を構えている間は、選択に付いてくる表示の追随を止める
       （翔伍の指摘：構えたままドアの近くを触ると選択され、図面がずれて見えた）。
       選択そのものは残し、図面（スクロール・PV）だけ動かさない。 */
    if (document.body && document.body.classList.contains("fsDraw") && HB.__put) return;
    if (!HB.__pageM || !HB.__pinH) return;
    const bar = document.getElementById("selBar"); if (!bar || bar.hidden) return;
    if (typeof sel === "undefined" || !sel) return;
    if (typeof dragging !== "undefined" && dragging) return;
    const els = document.querySelectorAll("#plan " + (sel.t === "p" ? `[data-pt="${sel.i}"]` : sel.t === "o" ? `[data-op="${sel.i}"]` : sel.t === "k" ? `[data-tk2="${sel.i}"]` : sel.t === "lt" ? `[data-lt2="${sel.i}"]` : ".selBlink")); if (!els.length) return;   /* CAD-373：選択表示が物その物のピンクになったので、目印は種類ごとの data 属性にする */
    let top = Infinity, bot = -Infinity;
    els.forEach(el => { const r = el.getBoundingClientRect(); if (!r.width && !r.height) return; if (r.top < top) top = r.top; if (r.bottom > bot) bot = r.bottom; });
    if (bot === -Infinity) return;
    const dy = bot - (bar.getBoundingClientRect().top - 6);
    if (dy <= 0) return;
    const card = document.getElementById("plan").parentNode;
    const room = card.scrollHeight - card.clientHeight - card.scrollTop;
    const d = Math.min(dy, Math.max(0, room));
    if (d <= 0) return;
    card.scrollTop += d;
    try { const vc = mViewCenterSvg(); PV.cx = vc[0]; PV.cy = vc[1]; } catch(e){}
  }
  let raf96 = 0;
  /* 旧 drawSelBar ラッパー（別名 _dsb96・後段でバーの下の余白調整＋rAF で panSel96）は段階1で blk02 の統合 drawSelBar へ畳み込み済み（後段として取り込み）。
     後段は panSel96 と raf96（どちらもこの IIFE の局所）を使うため、後段の実体を HB へ登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。rAF 行が元のラッパーで try の外にあった点は、登録した実体の中でも try の外のままにしてある。 */
  HB.__dsbPost54 = function(){
    try {
      const bar = document.getElementById("selBar"), plan = document.getElementById("plan"), card = plan ? plan.parentNode : null;
      if (card){
        /* CAD-361：全画面で物を構えている間は padding-bottom も付けない（図面を動かさない）。
           付けないだけで、バーを閉じた時の付け外しは従来どおり。 */
        if (HB.__pageM && bar && !bar.hidden && HB.__pinH){ if (!(document.body.classList.contains("fsDraw") && HB.__put)) card.style.setProperty("padding-bottom", (bar.offsetHeight + 14) + "px", "important"); }
        else card.style.removeProperty("padding-bottom");
      }
    } catch(e){}
    if (window.requestAnimationFrame && !raf96) raf96 = requestAnimationFrame(() => { raf96 = 0; try { panSel96(); } catch(e){} });
  };
})();
