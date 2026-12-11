
/* ---------- 庇（外のサッシの上）：平面図・見積・3D hisashi ---------- */
(function(){
  const okSash = s => !!s && s.host && s.host.t === "e" && !/室内ドア|クローゼット/.test(s.cat);
  window.hisashiSvg = function(P, sc){
    const pl = pts();
    return (S.sashes || []).map((s, i) => {
      if (!(s.hisashi > 0) || !okSash(s)) return "";
      const seg = hostSeg(s.host); if (!seg) return "";
      const a = seg[0], c = seg[1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
      let n = [u[1], -u[0]]; const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      if (inside([m[0] + n[0] * 30, m[1] + n[1] * 30], pl)) n = [-n[0], -n[1]];
      const p0 = s.pos - 100, p1 = s.pos + s.w + 100, d = s.hisashi, q = (tt, k) => P([a[0] + u[0] * tt + n[0] * k, a[1] + u[1] * tt + n[1] * k]);
      const f = [q(p0, 0), q(p1, 0), q(p1, d), q(p0, d)].map(v => v.join(",")).join(" "), mid = q((p0 + p1) / 2, d / 2), sw = Math.max(1, 6 * sc);
      const lab = (d * sc >= 15 && (p1 - p0) * sc >= 30) ? `<text x="${mid[0]}" y="${mid[1] + 4}" text-anchor="middle" style="font-size:11px;font-weight:800;fill:#6B5326">庇</text>` : "";
      return `<g pointer-events="none"><polygon points="${f}" fill="#C9A877" fill-opacity=".28" stroke="#8A6A3A" stroke-width="${sw}" stroke-dasharray="${sw * 3} ${sw * 2}"/>${lab}</g>`;
    }).join("");
  };
  /* 旧 planExtras ラッパー（別名 pe・後段で hisashiSvg(P, sc) を足す）は段階2で blk02 の統合 planExtras へ畳み込み済み（実行順は本体の後）。
     hisashiSvg はこの IIFE 内で window へ代入される関数のため、段の実体はそれを呼ぶ登録だけを旧位置に残す（HB 内部専用の口。registry の95種には含めない）。 */
  HB.__peStage07 = function(P, sc){ return hisashiSvg(P, sc); };
  function addBtn(){
    const bar = document.getElementById("selBar"); if (!bar || bar.hidden || !sel || sel.t !== "o") return;
    const s = S.sashes[sel.i], box = bar.querySelector(".sbL.o"); if (!box || !okSash(s) || box.querySelector("#sbHis")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "sbHis"; b.textContent = "庇：" + (s.hisashi > 0 ? s.hisashi + " ▸" : "なし ▸");
    box.appendChild(b); box.style.gridTemplateRows = "repeat(4,34px)";
    b.onclick = () => {
      const set = v => { pushUndo(); if (v > 0) s.hisashi = v; else delete s.hisashi; save(); drawPlan(); toast(v > 0 ? `庇 出${v}mm を付けました` : "庇をなしにしました"); };
      pickOne("庇（窓の上の小さい屋根）の出幅", [["0", "なし", "#C62828"], ["300", "300"], ["450", "450"], ["600", "600"], ["900", "900"], ["pad", "数字で"]], v => {
        if (v === "pad"){ openPad({title: "庇の出幅", unit: "mm", value: s.hisashi || 600, done: x => { if (x != null) set(Math.max(0, x)); }}); return; }
        set(+v);
      });
    };
  }
  /* 旧 drawSelBar ラッパー（別名 dsb・後段で addBtn）は段階1で blk02 の統合 drawSelBar へ畳み込み済み（後段として取り込み）。
     addBtn はこの IIFE の局所関数のため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__dsbPost07 = addBtn;
})();
