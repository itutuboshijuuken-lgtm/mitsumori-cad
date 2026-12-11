
/* ---------- かんたん／くわしく：はじめての人は「かんたん」（部屋・窓・ドア・床壁天井だけ）。こだわる人は「くわしく」 ---------- */
(function(){
  const st = document.createElement("style");
  st.textContent = ".ezHide,#fxMenu.ezHide{display:none!important} body.ezEasy #toolTabs [data-tt=light]{display:none!important} body.ezEasy #toolCh2 :is([data-tk=floor],[data-tk=ceil],[data-tk=dansa],[data-tk=pillar],[data-tk=acout],[data-tk=makura],[data-tk=chudan],[data-tk=yukashu],[data-tk=yukaten],[data-tk=geta]){display:none!important} #ezBtn{margin-left:auto;min-height:32px;padding:0 12px;border-radius:16px;border:1.5px solid #fff;background:rgba(255,255,255,.15);color:#fff;font-weight:800;font-size:13px;white-space:nowrap}";
  document.head.appendChild(st);
  const KEY = "rcad_easy";
  const isEasy = () => false;   // CAD-89：くわしく固定（かんたん表示は廃止。ezApply は常に詳細側を適用し、ezHide を外す）
  const setEasy = v => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch(e){} ezApply(true); toast(v ? "かんたん表示にしました" : "くわしく表示にしました"); };
  const row = document.getElementById("tradeRow");
  let btn = document.getElementById("ezBtn");
  /* CAD-89：切替ピル（#ezBtn）は作らない（くわしく固定）。btn は null のまま（以降の if (btn) で安全） */
  const cls = (els, on) => els.forEach(e => { if (e) e.classList.toggle("ezHide", !!on); });
  // 見出しから、次の見出しまでをまとめて隠す
  function group(h){
    const els = [h]; let n = h.nextElementSibling;
    while (n && n.tagName !== "H2"){ els.push(n); n = n.nextElementSibling; }
    return els;
  }
  function ezApply(force){
    try {
      const easy = isEasy();
      document.body.classList.toggle("ezEasy", easy);   // ボタンが作り直されても、CSSで常に隠す（出たり消えたりで図面がビクつかないように）
      if (btn) btn.textContent = easy ? "かんたん表示 ▸ くわしく" : "くわしく表示 ▸ かんたんに";
      if (row) [...row.children].forEach(c => { if (c.id !== "ezBtn") c.classList.toggle("ezHide", easy); });
      if (easy && HB.__trade){ const b0 = row && row.querySelector('[data-trade=""]'); if (b0) b0.click(); }
      // ② 間取り：「その他」「照明」の道具を隠す
      const tt = document.getElementById("toolTabs");
      if (tt){
        const hid = [...tt.children].filter(b => /照明/.test(b.textContent));
        cls(hid, easy);
        const t2 = document.getElementById("toolCh2"); if (t2) cls([...t2.querySelectorAll("[data-tk]")].filter(b => /^(floor|ceil|dansa|pillar|acout|makura|chudan|yukashu|yukaten|geta)$/.test(b.dataset.tk)), easy);
        if (easy && !HB.__nbtut && typeof toolOpen !== "undefined" && (toolOpen === "light")){ toolOpen = "part"; try { ltTool = null; drawToolsUI(); } catch(e){} }
      }
      // ③ 室内図：壁に置く物の一覧を隠す
      cls([document.getElementById("fxMenu"), document.getElementById("fxHint")], easy);
      // ④ 仕様（内装リフォーム）：こだわる人向けの項目を隠す
      const s4 = document.getElementById("st4"), rf = typeof RF === "function" && RF();
      if (s4){
        const hs = [...s4.querySelectorAll("h2")];
        const NAMES = /^(断熱材|完了清掃|建具枠|垂れ壁|部分工事)/;
        hs.forEach(h => { const nm = h.textContent.trim(); if (NAMES.test(nm)) cls(group(h), easy && rf); });
        cls([...s4.querySelectorAll("details.rfAdv")], easy && rf);
        s4.querySelectorAll("p.hint").forEach(h => { if (h.dataset.ezo){ h.innerHTML = h.dataset.ezo; delete h.dataset.ezo; } });
        if (!easy || !rf) s4.querySelectorAll(".ezHide").forEach(e => e.classList.remove("ezHide"));
      }
    } catch(e){}
  }
  window.ezApply = ezApply;
  /* 旧 go ラッパー（別名 g）は段階1で blk02 の統合 go へ畳み込み済み（ezApply() は後段として取り込み）。 */
  document.addEventListener("click", () => { setTimeout(ezApply, 60); setTimeout(ezApply, 400); }, true);
  setInterval(ezApply, 900); ezApply();
})();
