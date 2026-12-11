
/* ---------- 見積に関係ない項目を隠す／入らない断熱は灰色（内装リフォーム・部屋ごとに分けない時） ---------- */
(function(){
  const st = () => document.getElementById("st4");
  function note(id, txt, afterEl, on){
    let n = document.getElementById(id);
    if (!n){ if (!on || !afterEl) return; n = document.createElement("p"); n.id = id; n.className = "hint rfWhy"; n.textContent = txt; n.style.cssText = "color:#777;margin:2px 0 6px"; afterEl.parentNode.insertBefore(n, afterEl.nextSibling); }
    n.style.display = on ? "" : "none";
  }
  function rfHideNA(){
    try {
      const s4 = st(); if (!s4 || s4.offsetParent === null) return;
      const isRf = typeof RF === "function" && RF();
      const split = isRf && typeof hasRoomFin === "function" && hasRoomFin();
      const on = isRf && !split;
      const hide = (els, v) => els.forEach(e => { if (e) e.style.display = v ? "none" : ""; });
      const rf0 = document.querySelector("#st4 > .rf");
      const cur = document.getElementById("rfCur");
      const curHead = rf0 && [...rf0.children].find(c => c.tagName === "H2" && /^既存の床/.test(c.textContent.trim()));
      const curHint = curHead && curHead.nextElementSibling && curHead.nextElementSibling.tagName === "P" ? curHead.nextElementSibling : null;
      const fl = document.getElementById("rfFloor"), flH = document.getElementById("flHead"), flC = document.getElementById("flType");
      const wm = document.getElementById("rfWallMat"), cm = document.getElementById("rfCeilMat");
      const noFl = on && S.rfFloor === "none", noW = on && S.rfWall === "none", noC = on && S.rfCeil === "none";
      hide([curHead, curHint, cur], noFl);
      if (flC && flC.parentNode === rf0) hide([flH, flC], noFl);
      hide([wm && wm.previousElementSibling, wm], noW);
      hide([cm && cm.previousElementSibling, cm], noC);
      note("rfWhyFl", "床の工事を選ぶと、いまの床と仕上げ材を選べます。", (flC && flC.parentNode === rf0) ? flC : fl, noFl);
      note("rfWhyW", "壁の工事を選ぶと、仕上げ材を選べます。", document.getElementById("rfWall"), noW);
      note("rfWhyC", "天井の工事を選ぶと、仕上げ材を選べます。", document.getElementById("rfCeil"), noC);
      /* 断熱：表示は残し、入らない時は灰色 */
      const rows = [...document.querySelectorAll("#st4 .danPart")].filter(x => x.classList.contains("sprow"));
      if (rows.length >= 3){
        let ff = [S.rfFloor], fw = [S.rfWall], fc = [S.rfCeil], unknown = false;
        if (split){ ff = []; fw = []; fc = []; try { roomStats(S.ch).forEach(m => { ff.push(m.f); fw.push(m.w); fc.push(m.c); }); } catch(e){ unknown = true; } }
        const ok = [
          !isRf || unknown || ff.some(v => v === "frame" || v === "new" || v === "oki"),
          !isRf || unknown || fw.some(v => v === "board"),
          !isRf || unknown || fc.some(v => v === "board" || v === "frame")
        ];
        rows.slice(0, 3).forEach((r, i) => {
          const gray = !ok[i];
          r.style.opacity = gray ? ".45" : ""; r.style.pointerEvents = gray ? "none" : "";
          let n = r.querySelector(".dnNote");
          if (!n && gray){ n = document.createElement("small"); n.className = "dnNote"; n.style.cssText = "display:block;color:#a33"; n.textContent = "この工事では入りません"; r.firstElementChild.appendChild(n); }
          if (n) n.style.display = gray ? "" : "none";
        });
      }
    } catch(e){}
  }
  window.rfHideNA = rfHideNA;
  /* 旧 go ラッパー（別名 g）は段階1で blk02 の統合 go へ畳み込み済み（rfHideNA() は後段として取り込み）。 */
  document.addEventListener("click", () => { setTimeout(rfHideNA, 0); setTimeout(rfHideNA, 200); }, true);
  setInterval(rfHideNA, 700); rfHideNA();
})();
